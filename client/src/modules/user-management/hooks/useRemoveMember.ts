import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateMembershipQueries } from "@/modules/tenant/query/tenant.invalidation";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { userManagementApi } from "../api/userManagement.api";

export const useRemoveMember = () => {
  const queryClient = useQueryClient();

  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: (id: number) => userManagementApi.removeMember(id),

    onSuccess: () => invalidateMembershipQueries(queryClient, tenantId),
  });
};
