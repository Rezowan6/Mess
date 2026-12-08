export const NotificationOutboxAudience = {
  USER: "user",
  ACTIVE_TENANT_MEMBERS: "active_tenant_members",
} as const;

export type NotificationOutboxAudience =
  (typeof NotificationOutboxAudience)[keyof typeof NotificationOutboxAudience];

export const NotificationOutboxStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
  SKIPPED: "skipped",
} as const;

export type NotificationOutboxStatus =
  (typeof NotificationOutboxStatus)[keyof typeof NotificationOutboxStatus];
