import { appTime } from "@/configs/time.js";
import {
  MealRequestNotificationEventType as EventType,
  MealRequestNotificationEventType,
  MealRequestNotificationOutboxStatus as OutboxStatus,
} from "./mealRequestNotification.constants.js";
import {
  RealtimeAction,
  RealtimeResource,
  type RealtimeActionType,
  type RealtimeResourceType,
} from "@/socket/realtime.constant.js";

export interface MealRequestNotificationEventInput {
  eventType: (typeof EventType)[keyof typeof EventType];
  mealRequestId: number;
  tenantId: number;
  mealSessionId: number;
  userId: number;
  targetDate: string;
  actorId: number | null;
  actorType: "user" | "system";
}

export const buildMealRequestNotificationEvent = ({
  eventType,
  mealRequestId,
  tenantId,
  mealSessionId,
  userId,
  targetDate,
  actorId,
  actorType,
}: MealRequestNotificationEventInput) => {
  const isCreated = eventType === EventType.REQUEST_CREATED;
  const dateLabel = appTime(targetDate).format("DD MMM YYYY");

  return {
    eventKey: `meal-request-${isCreated ? "created" : "approved"}:${mealRequestId}`,
    eventType,
    mealRequestId,
    tenantId,
    mealSessionId,
    userId,
    actorId,
    actorType,
    notificationType: isCreated
      ? "MEAL_REQUEST_CREATED"
      : "MEAL_REQUEST_APPROVED",
    title: isCreated ? "Meal Request Created" : "Meal Approved",
    message: isCreated
      ? `Your meal request for ${dateLabel} has been submitted.`
      : `Your meal request for ${dateLabel} has been approved and your meal entry has been created.`,
    status: OutboxStatus.PENDING,
    attempts: 0,
    availableAt: new Date(),
    lockedBy: null,
    lockedAt: null,
    leaseExpiresAt: null,
    notificationId: null,
    lastError: null,
    completedAt: null,
  };
};

export const getMealNotificationRetryDelayMs = (
  attempt: number,
  random: () => number = Math.random,
): number => {
  const maximumDelayMs = 15 * 60 * 1_000;
  const delay = Math.min(1_000 * 2 ** Math.max(0, attempt - 1), maximumDelayMs);
  return Math.floor(delay * (0.5 + random()));
};

export const groupMealNotificationInvalidations = (
  events: Array<{ tenantId: number; mealSessionId: number }>,
): Array<{ tenantId: number; mealSessionId: number }> => {
  const grouped = new Map<
    string,
    { tenantId: number; mealSessionId: number }
  >();
  for (const event of events) {
    grouped.set(`${event.tenantId}:${event.mealSessionId}`, {
      tenantId: event.tenantId,
      mealSessionId: event.mealSessionId,
    });
  }
  return [...grouped.values()];
};

export const buildMealNotificationInvalidationPayload = (
  tenantId: number,
  mealSessionId: number,
) => ({
  resource: "notification" as const,
  action: "updated" as const,
  tenantId,
  mealSessionId,
});

export const emitMealNotificationInvalidations = (
  events: Array<{ tenantId: number; mealSessionId: number }>,
  emit: (
    payload: ReturnType<typeof buildMealNotificationInvalidationPayload>,
  ) => void,
): void => {
  for (const { tenantId, mealSessionId } of groupMealNotificationInvalidations(
    events,
  )) {
    emit(buildMealNotificationInvalidationPayload(tenantId, mealSessionId));
  }
};

export const emitMealApprovalDomainInvalidations = (
  events: Array<{
    eventType: MealRequestNotificationEventType;
    tenantId: number;
    mealSessionId: number;
  }>,
  emit: (payload: {
    resource: RealtimeResourceType;
    action: RealtimeActionType;
    tenantId: number;
    mealSessionId: number;
  }) => void,
): void => {
  const grouped = new Map<
    string,
    {
      tenantId: number;
      mealSessionId: number;
    }
  >();

  for (const event of events) {
    if (event.eventType !== EventType.REQUEST_APPROVED) continue;

    const key = `${event.tenantId}:${event.mealSessionId}`;

    grouped.set(key, {
      tenantId: event.tenantId,
      mealSessionId: event.mealSessionId,
    });
  }

  for (const { tenantId, mealSessionId } of grouped.values()) {
    emit({
      resource: RealtimeResource.MEAL_REQUEST,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    });

    emit({
      resource: RealtimeResource.MEAL_ENTRY,
      action: RealtimeAction.CREATED,
      tenantId,
      mealSessionId,
    });

    emit({
      resource: RealtimeResource.MEAL_PLANNING,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    });
  }
};

export const shouldRetryMealNotificationPush = (result: {
  failed: number;
}): boolean => result.failed > 0;
