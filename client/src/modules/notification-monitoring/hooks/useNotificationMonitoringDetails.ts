import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";

export const useNotificationMonitoringDetails = (
  source: string,
  sourceEventId: string,
  enabled = true,
) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.notification(source, sourceEventId),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getNotification(source, sourceEventId, signal)
        .then((res) => res.data),
    enabled,
  });
};
