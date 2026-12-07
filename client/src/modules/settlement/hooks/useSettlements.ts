import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import type { ISettlementListParams } from "../types/settlement.types";

export const useSettlements = (params: Partial<ISettlementListParams> = {}) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = [
    ...queryKeys.settlements.all(tenantId, mealSessionId),
    "list",
  ] as const;

  return useQuery({
    queryKey: queryKeys.settlements.list(tenantId, mealSessionId, params),
    queryFn: () => settlementApi.getAll(params),
    enabled: Boolean(tenantId && mealSessionId),
    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },
    staleTime: 1000 * 60,
  });
};