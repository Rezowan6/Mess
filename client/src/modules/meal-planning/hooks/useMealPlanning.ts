import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { mealPlanningApi } from "../api/mealPlanning.api";

import type {
  IMealPlanningQuery,
  IMealPlanningResponse,
} from "../types/mealPlanning.types";

export const useMealPlanning = (query: IMealPlanningQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery<IMealPlanningResponse>({
    queryKey: queryKeys.mealPlannings.daily({
      tenantId,
      mealSessionId,
      ...query,
    }),

    queryFn: () => mealPlanningApi.getDailyMealPlanning(query),

    enabled: Boolean(tenantId && mealSessionId),

    // Keep previous data during tab/search/page changes.
    placeholderData: keepPreviousData,

    // Avoid unnecessary immediate refetching.
    staleTime: 15_000,

    gcTime: 5 * 60 * 1000,

    refetchOnWindowFocus: true,
  });
};
