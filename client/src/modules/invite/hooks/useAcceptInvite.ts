import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateTenantQueries } from "@/modules/tenant/query/tenant.invalidation";
import { inviteApi } from "../api/invite.api";

export const useAcceptInvite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      token: string;
      name: string;
      password: string;
    }) => {
      return inviteApi.acceptInvite(payload);
    },

    onSuccess: () => invalidateTenantQueries(queryClient),
  });
};
