import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import type { ISettlementListParams } from "../types/settlement.types";

export const useSettlementSummary = (
  params: Omit<
    Partial<ISettlementListParams>,
    "page" | "limit" | "sortBy" | "sortOrder" | "search"
  > = {},
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.settlements.summary(tenantId, mealSessionId, params),
    queryFn: () => settlementApi.getSummary(params),
    enabled: Boolean(tenantId && mealSessionId),
    staleTime: 1000 * 60,
  });
};
