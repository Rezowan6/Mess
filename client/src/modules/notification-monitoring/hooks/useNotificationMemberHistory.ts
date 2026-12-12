import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";
import type { NotificationMonitoringQuery } from "../types/notificationMonitoring.types";

export const useNotificationMemberHistory = (
  userId: number,
  params: NotificationMonitoringQuery,
) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.member(userId, {
      page: params.page,
      limit: params.limit,
    }),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getMemberHistory(userId, params, signal)
        .then((res) => res.data),
    enabled: !!userId,
  });
};
