import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateMembershipQueries } from "@/modules/tenant/query/tenant.invalidation";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { userManagementApi } from "../api/userManagement.api";

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: string }) =>
      userManagementApi.updateRole(id, role),

    onSuccess: () => invalidateMembershipQueries(queryClient, tenantId),
  });
};
