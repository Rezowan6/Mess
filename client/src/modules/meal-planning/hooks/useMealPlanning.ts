import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { mealPlanningApi } from "../api/mealPlanning.api";

import type {
  IMealPlanningQuery,
  IMealPlanningResponse,
} from "../types/mealPlanning.types";

export const useMealPlanning = (query: IMealPlanningQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.mealPlannings.all({ tenantId, mealSessionId });
  const queryKey = queryKeys.mealPlannings.daily({
    tenantId,
    mealSessionId,
    ...query,
  });
  const placeholderBaseKey = [...baseKey, "daily", query.meal];

  return useQuery<IMealPlanningResponse>({
    queryKey,

    queryFn: () => mealPlanningApi.getDailyMealPlanning(query),

    enabled: Boolean(tenantId && mealSessionId),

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
};
