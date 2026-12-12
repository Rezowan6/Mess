import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";
import type { NotificationMonitoringQuery } from "../types/notificationMonitoring.types";

export const useNotificationTenantSummary = (
  tenantId: number,
  params: NotificationMonitoringQuery,
) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.tenant(tenantId, {
      page: params.page,
      limit: params.limit,
    }),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getTenantSummary(tenantId, params, signal)
        .then((res) => res.data),
    enabled: !!tenantId,
  });
};
