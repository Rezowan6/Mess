import { useQuery } from "@tanstack/react-query";

import { expenseApi } from "../api/expense.api";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type {
  IExpenseListResponse,
  IExpenseQuery,
} from "../types/expense.types";

export const useExpenses = (params?: IExpenseQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.expenses.list(tenantId, mealSessionId);

  return useQuery<IExpenseListResponse>({
    queryKey: [...baseKey, params],

    queryFn: async () => await expenseApi.getAll(params),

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
