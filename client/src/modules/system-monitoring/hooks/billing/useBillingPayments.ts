import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { BillingListParams } from "../../types/billingMonitoring.types";

export const useBillingPayments = (params: BillingListParams) => {
  return useQuery({
    queryKey: systemMonitoring.billing.payments(params),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getBillingPayments(params, signal),
    staleTime: MONITORING_POLL_MS.billingLists,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.billingLists),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
    placeholderData: (previous) => previous,
  });
};
