import { API } from "@/shared/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants/api";
import type {
  NotificationMonitoringQuery,
  NotificationMonitoringOverview,
  NotificationMonitoringListResponse,
  NotificationMonitoringDetailResponse,
  NotificationMonitoringTenantSummaryListResponse,
  NotificationMonitoringRetryStageResponse,
  NotificationMonitoringRetryBatchResponse,
} from "../types/notificationMonitoring.types";

export const notificationMonitoringApi = {
  getOverview: (
    params: Partial<NotificationMonitoringQuery>,
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringOverview>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.OVERVIEW,
      { params, signal },
    ),

  getNotifications: (
    params: NotificationMonitoringQuery,
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringListResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.NOTIFICATIONS,
      { params, signal },
    ),

  getNotification: (
    source: string,
    sourceEventId: string,
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringDetailResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.NOTIFICATION(source, sourceEventId),
      { signal },
    ),

  getTenantSummaries: (
    params: { page: number; limit: number },
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringTenantSummaryListResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.TENANTS,
      { params, signal },
    ),

  getTenantSummary: (
    tenantId: number,
    params: { page: number; limit: number },
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringListResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.TENANT(tenantId),
      { params, signal },
    ),

  getMemberHistory: (
    userId: number,
    params: { page: number; limit: number },
    signal?: AbortSignal,
  ) =>
    API.get<NotificationMonitoringListResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.MEMBER(userId),
      { params, signal },
    ),

  retryStage: (source: string, sourceEventId: string, stage: string) =>
    API.post<NotificationMonitoringRetryStageResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.RETRY_STAGE(
        source,
        sourceEventId,
        stage,
      ),
    ),

  retryBatch: (
    items: { source: string; sourceEventId: string; stage: string }[],
  ) =>
    API.post<NotificationMonitoringRetryBatchResponse>(
      API_ENDPOINTS.NOTIFICATION_MONITORING.RETRY_BATCH,
      { items },
    ),
};
