import { env } from "@/configs/env.js";
import sequelize from "@/configs/db.js";
import { canAcquireSchedulerLease } from "@/jobs/mealRequest/mealRequest.scheduler.logic.js";
import { MealRequestAutomationOutbox } from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import { MealRequestGenerationOutbox } from "@/modules/mealRequest/mealRequestGenerationOutbox.model.js";
import { MealRequestRealtimeRelayState } from "@/modules/mealRequest/mealRequestRealtimeRelayState.model.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { RealtimeAction, RealtimeResource } from "@/socket/realtime.constant.js";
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
          resource: RealtimeResource.MEAL_ENTRY,
          action: RealtimeAction.CREATED,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          date: event.targetDate,
        },
      );
    } else {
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

    let generationCursor = state.generationCursor;
    let approvalCursor = state.approvalCursor;
    let notificationCursor = state.notificationCursor;

    const createdRequests = await MealRequestGenerationOutbox.findAll({
      where: { id: { [Op.gt]: generationCursor } },
      attributes: ["id", "tenantId", "mealSessionId", "targetDate"],
      order: [["id", "ASC"]],
      limit: BATCH_SIZE,
    });

    if (createdRequests.length > 0) {
      emitInvalidations(createdRequests, false);
      generationCursor = createdRequests[createdRequests.length - 1]!.id;
      await persistRelayCursors({
        generationCursor,
        approvalCursor,
        notificationCursor,
      });
    }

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

    const notificationEvents = await MealRequestAutomationOutbox.findAll({
      where: { id: { [Op.gt]: notificationCursor } },
      attributes: ["id", "status", "notificationId"],
      order: [["id", "ASC"]],
      limit: BATCH_SIZE,
    });

    if (notificationEvents.length > 0) {
      const readyEvents = [];
      for (const event of notificationEvents) {
        if (event.status === "pending" || event.status === "processing") break;
        readyEvents.push(event);
      }

      const notificationIds = readyEvents
        .map((event) => event.notificationId)
        .filter((id): id is number => id !== null);
      const notifications = await NotificationModel.findAll({
        where: { id: { [Op.in]: notificationIds } },
      });

      for (const notification of notifications) {
        socketService.emitToTenantUser(
          notification.tenantId,
          notification.userId,
          SocketEvent.NOTIFICATION,
          notification,
        );
      }

      if (readyEvents.length > 0) {
        notificationCursor = readyEvents[readyEvents.length - 1]!.id;
        await persistRelayCursors({
          generationCursor,
          approvalCursor,
          notificationCursor,
        });
      }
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
