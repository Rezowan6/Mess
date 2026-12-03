import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { paymentApi } from "../api/payment.api";

export const useVerifyPayment = () => {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: (paymentId: number) => paymentApi.verify(paymentId),

    onSuccess: async (_response, paymentId) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.byId(tenantId, paymentId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.list(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.all(tenantId),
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
