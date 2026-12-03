import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { queryKeys } from "@/shared/constants/queryKeys";
import { subscriptionApi } from "../api/subscription.api";

export const useModuleAccess = () => {
  const tenantId = useCurrentTenantId();

  return useQuery({
    queryKey: queryKeys.subscriptions.access(tenantId),
    queryFn: subscriptionApi.getAccessSnapshot,

    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
};
