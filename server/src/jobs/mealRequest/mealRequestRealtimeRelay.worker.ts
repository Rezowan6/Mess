import { env } from "@/configs/env.js";
import sequelize from "@/configs/db.js";
import { canAcquireSchedulerLease } from "@/jobs/mealRequest/mealRequest.scheduler.logic.js";
import { MealRequestAutomationOutbox } from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import {
  MealRequestGenerationOutbox,
  MealRequestGenerationOutboxStatus,
} from "@/modules/mealRequestGenerationJob/mealRequestGenerationOutbox.model.js";
import { MealRequestRealtimeRelayState } from "@/modules/mealRequest/mealRequestRealtimeRelayState.model.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { Op } from "sequelize";
import type { Transaction } from "sequelize";

const BATCH_SIZE = 250;
const RELAY_LOCK_KEY = "meal-request-realtime-relay";
const RELAY_LEASE_MS = 60_000;
const RELAY_ID = `${hostname().slice(0, 40)}:${process.pid}:${randomUUID()}`;

let relayTask: ReturnType<typeof cron.schedule> | null = null;
let activeCycle: Promise<void> | null = null;

const acquireRelayLease = async (now: Date): Promise<boolean> =>
  sequelize.transaction(async (transaction: Transaction) => {
    const state = await MealRequestRealtimeRelayState.findByPk(RELAY_LOCK_KEY, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!state) {
      throw new Error("Meal request realtime relay state row is missing.");
    }

    if (
      !canAcquireSchedulerLease({
        lockedBy: state.lockedBy,
        leaseExpiresAt: state.leaseExpiresAt,
        owner: RELAY_ID,
        now,
      })
    ) {
      return false;
    }

    await state.update(
      {
        lockedBy: RELAY_ID,
        leaseExpiresAt: new Date(now.getTime() + RELAY_LEASE_MS),
      },
      { transaction },
    );
    return true;
  });

const persistRelayCursors = async ({
  generationCursor,
  approvalCursor,
  notificationCursor,
}: {
  generationCursor: number;
  approvalCursor: number;
  notificationCursor: number;
}): Promise<void> => {
  const [updated] = await MealRequestRealtimeRelayState.update(
    {
      generationCursor,
      approvalCursor,
      notificationCursor,
      leaseExpiresAt: new Date(Date.now() + RELAY_LEASE_MS),
    },
    {
      where: {
        lockKey: RELAY_LOCK_KEY,
        lockedBy: RELAY_ID,
      },
    },
  );

  if (updated !== 1) {
    throw new Error("Meal request realtime relay lease was lost.");
  }
};

const releaseRelayLease = async (): Promise<void> => {
  await MealRequestRealtimeRelayState.update(
    { lockedBy: null, leaseExpiresAt: null },
    { where: { lockKey: RELAY_LOCK_KEY, lockedBy: RELAY_ID } },
  );
};

const emitInvalidations = (
  events: Array<{
    tenantId: number;
    mealSessionId: number;
    targetDate: string;
  }>,
  approved: boolean,
): void => {
  const grouped = new Map<string, (typeof events)[number]>();

  for (const event of events) {
    grouped.set(
      `${event.tenantId}:${event.mealSessionId}:${event.targetDate}`,
      event,
    );
  }

  for (const event of grouped.values()) {
    if (approved) {
      socketService.emitToMealSession(
        event.tenantId,
        event.mealSessionId,
        SocketEvent.DATA_UPDATED,
        {
          resource: RealtimeResource.MEAL_REQUEST,
          action: RealtimeAction.UPDATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
      socketService.emitToMealSession(
        event.tenantId,
        event.mealSessionId,
        SocketEvent.DATA_UPDATED,
        {
          resource: RealtimeResource.MEAL_PLANNING,
          action: RealtimeAction.UPDATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
      socketService.emitToMealSession(
        event.tenantId,
        event.mealSessionId,
        SocketEvent.DATA_UPDATED,
        {
          resource: RealtimeResource.MEAL_ENTRY,
          action: RealtimeAction.CREATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
    } else {
      // The new requests show in the planning, and they are new rows in the request lists too
      socketService.emitToMealSession(
        event.tenantId,
        event.mealSessionId,
        SocketEvent.DATA_UPDATED,
        {
          resource: RealtimeResource.MEAL_PLANNING,
          action: RealtimeAction.UPDATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
      socketService.emitToMealSession(
        event.tenantId,
        event.mealSessionId,
        SocketEvent.DATA_UPDATED,
        {
          resource: RealtimeResource.MEAL_REQUEST,
          action: RealtimeAction.CREATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
    }
  }
};

const relayCommittedEvents = async (): Promise<void> => {
  const now = new Date();
  if (!(await acquireRelayLease(now))) return;

  try {
    const state = await MealRequestRealtimeRelayState.findByPk(RELAY_LOCK_KEY);
    if (!state || state.lockedBy !== RELAY_ID) {
      throw new Error("Meal request realtime relay lease was lost.");
    }

    const generationCursor = state.generationCursor;
    let approvalCursor = state.approvalCursor;
    const notificationCursor = state.notificationCursor;

    // Generation events are taken by status, not by id. An id is given out when a row is
    // inserted, but the row is visible only after its transaction commits. With several
    // workers a lower id can appear after a higher one, and a cursor would skip it for good.
    const createdRequests = await MealRequestGenerationOutbox.findAll({
      where: { status: MealRequestGenerationOutboxStatus.PENDING },
      attributes: ["id", "tenantId", "mealSessionId", "targetDate"],
      order: [["id", "ASC"]],
      limit: BATCH_SIZE,
    });

    if (createdRequests.length > 0) {
      emitInvalidations(createdRequests, false);

      await MealRequestGenerationOutbox.update(
        {
          status: MealRequestGenerationOutboxStatus.COMPLETED,
          completedAt: new Date(),
          lockedAt: null,
        },
        {
          where: {
            id: { [Op.in]: createdRequests.map((event) => event.id) },
            status: MealRequestGenerationOutboxStatus.PENDING,
          },
        },
      );
    }

    // ...the approvals part below stays as it is

    const approvals = await MealRequestAutomationOutbox.findAll({
      where: { id: { [Op.gt]: approvalCursor } },
      attributes: ["id", "tenantId", "mealSessionId", "targetDate"],
      order: [["id", "ASC"]],
      limit: BATCH_SIZE,
    });

    if (approvals.length > 0) {
      emitInvalidations(approvals, true);
      approvalCursor = approvals[approvals.length - 1]!.id;
      await persistRelayCursors({
        generationCursor,
        approvalCursor,
        notificationCursor,
      });
    }
  } finally {
    await releaseRelayLease();
  }
};

export const startMealRequestRealtimeRelay = async (): Promise<void> => {
  if (relayTask) return;

  const relayState =
    await MealRequestRealtimeRelayState.findByPk(RELAY_LOCK_KEY);
  if (!relayState) {
    throw new Error("Meal request realtime relay state row is missing.");
  }

  relayTask = cron.schedule(
    "*/2 * * * * *",
    async () => {
      if (activeCycle) return;
      activeCycle = relayCommittedEvents()
        .catch((error: unknown) => {
          logger.error(
            { error, relayId: RELAY_ID },
            "Meal automation realtime relay failed",
          );
        })
        .finally(() => {
          activeCycle = null;
        });
      await activeCycle;
    },
    {
      name: "meal-request-realtime-relay",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopMealRequestRealtimeRelay = async (): Promise<void> => {
  relayTask?.stop();
  relayTask = null;

  if (activeCycle) await activeCycle;
};
