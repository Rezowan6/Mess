import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";

export const useBillingOverview = () => {
  return useQuery({
    queryKey: systemMonitoring.billing.overview(),
    queryFn: ({ signal }) => systemMonitoringApi.getBillingOverview(signal),
    staleTime: MONITORING_POLL_MS.billingOverview,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.billingOverview),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
