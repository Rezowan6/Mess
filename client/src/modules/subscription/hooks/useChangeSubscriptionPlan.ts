import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

import { subscriptionApi } from "../api/subscription.api";

interface Variables {
  subscriptionId: number;
  planId: number;
}

export const useChangeSubscriptionPlan = () => {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: ({ subscriptionId, planId }: Variables) =>
      subscriptionApi.changePlan(subscriptionId, { planId }),

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.current(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.mySubscriptions(tenantId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.byId(
            tenantId,
            variables.subscriptionId,
          ),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.payments.list(tenantId),
        }),
      ]);
    },
  });
};
