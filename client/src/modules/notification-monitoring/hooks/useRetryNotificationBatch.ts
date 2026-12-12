import { useMutation } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { invalidateNotificationMonitoring } from "../query/notificationMonitoring.invalidation";

export const useRetryNotificationBatch = () => {
  return useMutation({
    mutationFn: (
      items: { source: string; sourceEventId: string; stage: string }[],
    ) => notificationMonitoringApi.retryBatch(items).then((res) => res.data),
    retry: false,
    onSuccess: () => {
      invalidateNotificationMonitoring.all();
    },
  });
};
