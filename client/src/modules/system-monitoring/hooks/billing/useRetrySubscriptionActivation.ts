import { useMutation, useQueryClient } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { BillingActionRequest } from "../../types/billingMonitoring.types";

export const useRetrySubscriptionActivation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      subscriptionId,
      payload,
    }: {
      subscriptionId: string;
      payload: BillingActionRequest;
    }) =>
      systemMonitoringApi.retrySubscriptionActivation(subscriptionId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.all(),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.subscriptionDiagnostics(
          variables.subscriptionId,
        ),
      });
    },
  });
};
