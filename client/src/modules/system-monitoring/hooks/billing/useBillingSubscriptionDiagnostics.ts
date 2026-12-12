import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";

export const useBillingSubscriptionDiagnostics = (
  subscriptionId: string | undefined,
) => {
  return useQuery({
    queryKey: systemMonitoring.billing.subscriptionDiagnostics(
      subscriptionId ?? "",
    ),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getSubscriptionDiagnostics(subscriptionId!, signal),
    enabled: Boolean(subscriptionId),
    staleTime: MONITORING_POLL_MS.billingDetails,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.billingDetails),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
