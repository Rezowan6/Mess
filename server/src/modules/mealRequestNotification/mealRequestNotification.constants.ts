export const MealRequestNotificationEventType = {
  REQUEST_CREATED: "request_created",
  REQUEST_APPROVED: "request_approved",
} as const;

export type MealRequestNotificationEventType =
  (typeof MealRequestNotificationEventType)[keyof typeof MealRequestNotificationEventType];

export const MealRequestNotificationOutboxStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  NOTIFICATION_CREATED: "notification_created",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestNotificationOutboxStatus =
  (typeof MealRequestNotificationOutboxStatus)[keyof typeof MealRequestNotificationOutboxStatus];

export const MealRequestNotificationChannelStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestNotificationChannelStatus =
  (typeof MealRequestNotificationChannelStatus)[keyof typeof MealRequestNotificationChannelStatus];
