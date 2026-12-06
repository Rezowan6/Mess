import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { queryKeys } from "@/shared/constants/queryKeys";
import { moduleAccessApi } from "../api/moduleAccess.api";

export const useModuleAccessConfigs = () => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.moduleAccess.list(tenantId, mealSessionId),
    queryFn: moduleAccessApi.getAll,
    enabled: Boolean(tenantId && mealSessionId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
    placeholderData: (previous) => previous,
  });
};