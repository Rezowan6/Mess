import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { paymentApi } from "../api/payment.api";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

export const useCreatePayment = () => {
  const queryClient = useQueryClient();

  const tenantId = useCurrentTenantId();
  return useMutation({
    mutationFn: paymentApi.create,

    meta: { suppressSuccessToast: true },

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.list(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.bySubscriptionId(
            tenantId,
            variables.subscriptionId,
          ),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.current(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.mySubscriptions(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.access(tenantId),
        }),
      ]);
    },
  });
};
