import { useMutation, useQueryClient } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { BillingActionRequest } from "../../types/billingMonitoring.types";

export const useRetryBillingJob = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      jobId,
      payload,
    }: {
      jobId: string;
      payload: BillingActionRequest;
    }) => systemMonitoringApi.retryReconciliationJob(jobId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.reconciliationJobs(),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.reconciliationJobDetails(
          variables.jobId,
        ),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.overview(),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.incidents(),
      });
    },
  });
};
