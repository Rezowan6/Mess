import { useQuery } from "@tanstack/react-query";
import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import { monitoringRefetchInterval } from "../../configs/monitoringQuery.config";
import type { BillingListParams } from "../../types/billingMonitoring.types";

export const useBillingPayments = (params: BillingListParams) => {
  return useQuery({
    queryKey: systemMonitoring.billing.payments(params),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getBillingPayments(params, signal),
    refetchInterval: monitoringRefetchInterval(),
    refetchIntervalInBackground: false,
  });
};
