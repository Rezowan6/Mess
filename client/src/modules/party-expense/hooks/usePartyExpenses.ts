import { useQuery } from "@tanstack/react-query";

import { partyExpenseApi } from "../api/partyExpense.api";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type { IPartyExpenseParams } from "../types/partyExpense.types";

export const usePartyExpenses = (params: IPartyExpenseParams) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.partyExpenses.list({ tenantId, mealSessionId });

  return useQuery({
    queryKey: [...baseKey, params],

    queryFn: () => partyExpenseApi.getAll(params),

    enabled: Boolean(tenantId && mealSessionId),

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },

    staleTime: 1000 * 60 * 5,
  });
};
