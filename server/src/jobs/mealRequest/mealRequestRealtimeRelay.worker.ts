import { env } from "@/configs/env.js";
import { MealRequestAutomationOutbox } from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import { MealRequestGenerationOutbox } from "@/modules/mealRequest/mealRequestGenerationOutbox.model.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { RealtimeAction, RealtimeResource } from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { Op } from "sequelize";

const BATCH_SIZE = 250;

let relayTask: ReturnType<typeof cron.schedule> | null = null;
let activeCycle: Promise<void> | null = null;
let generationCursor = 0;
let approvalCursor = 0;
let notificationCursor = 0;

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
  const createdRequests = await MealRequestGenerationOutbox.findAll({
    where: { id: { [Op.gt]: generationCursor } },
    attributes: ["id", "tenantId", "mealSessionId", "targetDate"],
    order: [["id", "ASC"]],
    limit: BATCH_SIZE,
  });

  if (createdRequests.length > 0) {
    emitInvalidations(createdRequests, false);
    generationCursor = createdRequests[createdRequests.length - 1]!.id;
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
    }
  }
};

export const startMealRequestRealtimeRelay = async (): Promise<void> => {
  if (relayTask) return;

  const [lastGenerationId, lastApprovalId] = await Promise.all([
    MealRequestGenerationOutbox.max("id"),
    MealRequestAutomationOutbox.max("id"),
  ]);

  generationCursor = Number(lastGenerationId) || 0;
  approvalCursor = Number(lastApprovalId) || 0;
  notificationCursor = Number(lastApprovalId) || 0;

  relayTask = cron.schedule(
    "*/2 * * * * *",
    async () => {
      if (activeCycle) return;
      activeCycle = relayCommittedEvents()
        .catch((error: unknown) => {
          logger.error({ error }, "Meal automation realtime relay failed");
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
