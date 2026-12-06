import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { queryKeys } from "@/shared/constants/queryKeys";
import { moduleAccessApi } from "../api/moduleAccess.api";

export const useModuleAccessConfig = (moduleKey: string) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.moduleAccess.detail(moduleKey, tenantId, mealSessionId),
    queryFn: () => moduleAccessApi.getByModuleKey(moduleKey),
    enabled: Boolean(moduleKey && tenantId && mealSessionId),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
  });
};