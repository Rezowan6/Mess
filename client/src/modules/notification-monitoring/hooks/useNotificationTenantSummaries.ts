import { useQuery } from "@tanstack/react-query";
import { notificationMonitoringApi } from "../api/notificationMonitoring.api";
import { notificationMonitoringKeys } from "../query/notificationMonitoring.querykey";

export const useNotificationTenantSummaries = (params: {
  page: number;
  limit: number;
}) => {
  return useQuery({
    queryKey: notificationMonitoringKeys.tenants(params),
    queryFn: ({ signal }) =>
      notificationMonitoringApi
        .getTenantSummaries(params, signal)
        .then((res) => res.data),
  });
};
