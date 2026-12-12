import { useMutation, useQueryClient } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { BillingActionRequest } from "../../types/billingMonitoring.types";

export const useReconcilePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      paymentId,
      payload,
    }: {
      paymentId: string;
      payload: BillingActionRequest;
    }) => systemMonitoringApi.reconcilePayment(paymentId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.all(),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.paymentDetails(variables.paymentId),
      });
    },
  });
};
