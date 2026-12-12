import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";
import type { NotificationMonitoringQuery } from "../types/notificationMonitoring.types";

export const useNotificationMonitoringOverview = (
  params?: Partial<NotificationMonitoringQuery>,
) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.overview(params),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getOverview(params || {}, signal)
        .then((res) => res.data),
    refetchInterval: 10000, // 10s bounded polling
    refetchIntervalInBackground: false,
  });
};
