import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { userManagementApi } from "../api/userManagement.api";
import type {
  IMemberListResponse,
  IMemberParams,
} from "../types/userManagement.types";

export const useMembers = (params: IMemberParams) => {
  const tenantId = useCurrentTenantId();
  const baseKey = queryKeys.tenants.members(tenantId);

  return useQuery<IMemberListResponse>({
    queryKey: [...baseKey, params],

    queryFn: async () => userManagementApi.getMembers(params),

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },

    enabled: !!tenantId,

    staleTime: 1000 * 60 * 5,
  });
};
