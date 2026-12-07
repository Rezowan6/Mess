import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

import { userManagementApi } from "../api/userManagement.api";

export const usePrefetchTenantMembers = () => {
  const tenantId = useCurrentTenantId();

  return useQuery({
    queryKey: queryKeys.tenants.allMembers(tenantId),
    queryFn: ({ signal }) => userManagementApi.getAllMembers(undefined, signal),

    enabled: Boolean(tenantId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
};
