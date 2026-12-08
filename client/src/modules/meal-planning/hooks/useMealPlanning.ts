import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";

import { mealPlanningApi } from "../api/mealPlanning.api";

import type {
  IMealPlanningQuery,
  IMealPlanningResponse,
} from "../types/mealPlanning.types";

export const useMealPlanning = (query: IMealPlanningQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { search, normalizedSearch, isDebouncing } = useDebouncedSearch(
    query.search ?? "",
  );
  const normalizedQuery = {
    ...query,
    search: normalizedSearch || undefined,
  };
  const requestQuery = { ...query, search: search || undefined };
  const baseKey = queryKeys.mealPlannings.all({ tenantId, mealSessionId });
  const queryKey = queryKeys.mealPlannings.daily({
    tenantId,
    mealSessionId,
    ...normalizedQuery,
  });
  const placeholderBaseKey = [...baseKey, "daily", normalizedQuery.meal];

  const result = useQuery<IMealPlanningResponse>({
    queryKey,

    queryFn: ({ signal }) =>
      mealPlanningApi.getDailyMealPlanning(requestQuery, signal),

    enabled: Boolean(tenantId && mealSessionId) && !isDebouncing,

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(
        0,
        placeholderBaseKey.length,
      );

      return JSON.stringify(previousBaseKey) ===
        JSON.stringify(placeholderBaseKey)
        ? previous
        : undefined;
    },

    // Avoid unnecessary immediate refetching.
    staleTime: 15_000,

    gcTime: 5 * 60 * 1000,

    refetchOnWindowFocus: true,
  });

  return withSearchQueryState(result, isDebouncing);
};
