import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";

import { mealPlanningApi } from "../api/mealPlanning.api";

import type {
  IMealPlanningQuery,
  IMealPlanningResponse,
  IMealType,
} from "../types/mealPlanning.types";

interface SearchState {
  search: string;
  normalizedSearch: string;
  isDebouncing: boolean;
}

const useMealTabQuery = (
  meal: IMealType,
  query: IMealPlanningQuery,
  { search, normalizedSearch, isDebouncing }: SearchState,
  enabled = true,
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  // Only the active tab is paginated; other tabs keep their first page cached
  const params: IMealPlanningQuery = {
    meal,
    ...(query.limit !== undefined ? { limit: query.limit } : {}),
    ...(query.meal === meal && query.cursor !== undefined
      ? { cursor: query.cursor }
      : {}),
  };

  const placeholderBaseKey = [
    ...queryKeys.mealPlannings.all({ tenantId, mealSessionId }),
    "daily",
    meal,
  ];

  return useQuery<IMealPlanningResponse>({
    queryKey: queryKeys.mealPlannings.daily({
      tenantId,
      mealSessionId,
      ...params,
      ...(normalizedSearch ? { search: normalizedSearch } : {}),
    }),

    queryFn: ({ signal }) =>
      mealPlanningApi.getDailyMealPlanning(
        { ...params, ...(search ? { search } : {}) },
        signal,
      ),

    enabled: enabled && Boolean(tenantId && mealSessionId) && !isDebouncing,

    // Keep previous rows only for the same tenant, session and meal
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

    staleTime: 15_000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
};

export const useMealPlanning = (query: IMealPlanningQuery) => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const searchState = useDebouncedSearch(query.search ?? "");

  const results = {
    breakfast: useMealTabQuery("breakfast", query, searchState),
    lunch: useMealTabQuery("lunch", query, searchState),
    dinner: useMealTabQuery("dinner", query, searchState),
    // Not prefetched until the guest meal feature is released
    guestMeal: useMealTabQuery(
      "guestMeal",
      query,
      searchState,
      query.meal === "guestMeal",
    ),
  };

  // Show cached data instantly, then silently revalidate it if stale
  useEffect(() => {
    void queryClient.refetchQueries(
      {
        queryKey: [
          ...queryKeys.mealPlannings.all({ tenantId, mealSessionId }),
          "daily",
          query.meal,
        ],
        type: "active",
        stale: true,
      },
      { cancelRefetch: false },
    );
  }, [queryClient, tenantId, mealSessionId, query.meal]);

  // Manual refresh updates every cached tab, not only the visible one
  const refetch = useCallback(
    () =>
      queryClient.refetchQueries({
        queryKey: queryKeys.mealPlannings.all({ tenantId, mealSessionId }),
        type: "active",
      }),
    [queryClient, tenantId, mealSessionId],
  );

  return {
    ...withSearchQueryState(results[query.meal], searchState.isDebouncing),
    refetch,
  };
};
