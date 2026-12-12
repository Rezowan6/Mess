import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  isQuietJobStatus,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { MonitoringJobStatus } from "../../types/systemMonitoring.types";

export const useBillingReconciliationJobDetails = (
  jobId: string | undefined,
  status?: string,
) => {
  const quiet = isQuietJobStatus(status as MonitoringJobStatus | undefined);

  return useQuery({
    queryKey: systemMonitoring.billing.reconciliationJobDetails(jobId ?? ""),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getReconciliationJobDetails(jobId!, signal),
    enabled: Boolean(jobId),
    staleTime: MONITORING_POLL_MS.billingDetails,
    refetchInterval: () =>
      quiet
        ? false
        : monitoringRefetchInterval(MONITORING_POLL_MS.billingDetails),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
