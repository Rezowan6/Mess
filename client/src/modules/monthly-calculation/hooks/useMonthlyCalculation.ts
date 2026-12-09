import { useQuery } from "@tanstack/react-query";

import { monthlyCalculationApi } from "../api/monthlyCalculation.api";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";

export const useMonthlyCalculation = (value = "") => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { search, normalizedSearch, isDebouncing } = useDebouncedSearch(value);

  const query = useQuery({
    queryKey: queryKeys.monthlyCalculations.current(
      tenantId,
      mealSessionId,
      normalizedSearch,
    ),
    queryFn: ({ signal }) => monthlyCalculationApi.getCurrent(search, signal),

    enabled: Boolean(tenantId && mealSessionId) && !isDebouncing,
    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, 4);
      const currentBaseKey = queryKeys.monthlyCalculations
        .current(tenantId, mealSessionId)
        .slice(0, 4);

      return JSON.stringify(previousBaseKey) === JSON.stringify(currentBaseKey)
        ? previous
        : undefined;
    },
  });

  return withSearchQueryState(query, isDebouncing);
};
