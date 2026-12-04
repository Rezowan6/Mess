import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import type { ISettlementListParams } from "../types/settlement.types";

export const useMySettlements = (
  params: Partial<ISettlementListParams> = {},
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.settlements.my(tenantId, mealSessionId, params),
    queryFn: () => settlementApi.getMy(params),
    enabled: Boolean(tenantId && mealSessionId),
    staleTime: 1000 * 60,
  });
};
