import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { mealPlanningApi } from "../api/mealPlanning.api";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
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

    staleTime: 0,

    refetchOnWindowFocus: true,
  });
};
