import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { subscriptionApi } from "../api/subscription.api";

export const useRenewSubscription = () => {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: (subscriptionId: number) =>
      subscriptionApi.renew(subscriptionId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.subscriptions.current(tenantId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.subscriptions.mySubscriptions(tenantId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.payments.list(tenantId),
      });
    },
  });
};
