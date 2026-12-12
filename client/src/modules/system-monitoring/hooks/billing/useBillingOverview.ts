import { useQuery } from "@tanstack/react-query";
import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import { monitoringRefetchInterval } from "../../configs/monitoringQuery.config";

export const useBillingOverview = () => {
  return useQuery({
    queryKey: systemMonitoring.billing.overview(),
    queryFn: ({ signal }) => systemMonitoringApi.getBillingOverview(signal),
    refetchInterval: monitoringRefetchInterval(),
    refetchIntervalInBackground: false,
  });
};
