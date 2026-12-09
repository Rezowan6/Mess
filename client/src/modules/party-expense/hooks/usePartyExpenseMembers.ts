import { useQuery } from "@tanstack/react-query";

import { partyExpenseApi } from "../api/partyExpense.api";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";

export const usePartyExpenseMembers = (
  partyExpenseId: number | undefined,
  value: string,
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { search, normalizedSearch, isDebouncing } = useDebouncedSearch(value);
  const query = useQuery({
    queryKey: queryKeys.partyExpenses.members(
      { tenantId, mealSessionId },
      partyExpenseId,
      normalizedSearch,
    ),
    queryFn: ({ signal }) => {
      if (partyExpenseId === undefined) {
        throw new Error("Party expense ID is required.");
      }

      return partyExpenseApi.getMembers(partyExpenseId, search, signal);
    },
    enabled:
      Boolean(tenantId && mealSessionId && partyExpenseId) && !isDebouncing,
    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, 5);
      const currentBaseKey = queryKeys.partyExpenses.members(
        { tenantId, mealSessionId },
        partyExpenseId,
      ).slice(0, 5);

      return JSON.stringify(previousBaseKey) === JSON.stringify(currentBaseKey)
        ? previous
        : undefined;
    },
    staleTime: 1000 * 60 * 5,
  });

  return withSearchQueryState(query, isDebouncing);
};
