import { useMutation } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { invalidateNotificationMonitoring } from "../query/notificationMonitoring.invalidation";

export const useRetryNotificationStage = () => {
  return useMutation({
    mutationFn: ({
      source,
      sourceEventId,
      stage,
    }: {
      source: string;
      sourceEventId: string;
      stage: string;
    }) =>
      notificationMonitoringApi
        .retryStage(source, sourceEventId, stage)
        .then((res) => res.data),
    retry: false,
    onSuccess: (data) => {
      invalidateNotificationMonitoring.notification(
        data.source,
        data.sourceEventId,
      );
      invalidateNotificationMonitoring.overview();
      invalidateNotificationMonitoring.notifications();
    },
  });
};
