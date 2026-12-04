import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";

export const useSettlement = (
  id: string | number,
  enabled = true,
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.settlements.detail(tenantId, mealSessionId, id),
    queryFn: () => settlementApi.getById(id),
    enabled: Boolean(
      tenantId &&
        mealSessionId &&
        Number(id) > 0 &&
        enabled,
    ),
    staleTime: 1000 * 60,
  });
};