import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";

export const useBillingPaymentDetails = (paymentId: string | undefined) => {
  return useQuery({
    queryKey: systemMonitoring.billing.paymentDetails(paymentId ?? ""),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getBillingPaymentDetails(paymentId!, signal),
    enabled: Boolean(paymentId),
    staleTime: MONITORING_POLL_MS.billingDetails,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.billingDetails),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
