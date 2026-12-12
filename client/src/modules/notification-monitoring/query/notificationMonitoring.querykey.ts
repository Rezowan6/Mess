import type { NotificationMonitoringQuery } from "../types/notificationMonitoring.types";

export const notificationMonitoringKeys = {
  all: ["notificationMonitoring"] as const,
  overview: (params?: Partial<NotificationMonitoringQuery>) =>
    [...notificationMonitoringKeys.all, "overview", params] as const,
  notifications: (params: NotificationMonitoringQuery) =>
    [...notificationMonitoringKeys.all, "notifications", params] as const,
  notification: (source: string, sourceEventId: string) =>
    [
      ...notificationMonitoringKeys.all,
      "notification",
      source,
      sourceEventId,
    ] as const,
  tenants: (params?: { page: number; limit: number }) =>
    [...notificationMonitoringKeys.all, "tenants", params] as const,
  tenant: (tenantId: number, params?: { page: number; limit: number }) =>
    [...notificationMonitoringKeys.all, "tenant", tenantId, params] as const,
  member: (userId: number, params?: { page: number; limit: number }) =>
    [...notificationMonitoringKeys.all, "member", userId, params] as const,
};

export const notificationMonitoring = notificationMonitoringKeys;
