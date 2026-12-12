import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";
import type { NotificationMonitoringQuery } from "../types/notificationMonitoring.types";

export const useNotificationMonitoringList = (
  params: NotificationMonitoringQuery,
) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.notifications(params),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getNotifications(params, signal)
        .then((res) => res.data),
  });
};
