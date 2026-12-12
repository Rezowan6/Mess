import { queryClient } from "@/services/queryClient";
import { notificationMonitoringKeys } from "./notificationMonitoring.querykey";

export const invalidateNotificationMonitoring = {
  overview: () => {
    queryClient.invalidateQueries({
      queryKey: notificationMonitoringKeys.overview(),
    });
  },
  notifications: () => {
    queryClient.invalidateQueries({ queryKey: notificationMonitoringKeys.all });
  },
  notification: (source: string, sourceEventId: string) => {
    queryClient.invalidateQueries({
      queryKey: notificationMonitoringKeys.notification(source, sourceEventId),
    });
  },
  all: () => {
    queryClient.invalidateQueries({ queryKey: notificationMonitoringKeys.all });
  },
};
