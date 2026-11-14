import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { mealPlanningApi } from "../api/mealPlanning.api";

import { invalidateMealPlanningQueries } from "../query/mealPlanning.invalidation";

import type { IRejectableMealType } from "../types/mealPlanning.types";

export const useRejectMeal = () => {
  const queryClient = useQueryClient();

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({ userId, meal }: { userId: number; meal: IRejectableMealType }) =>
      mealPlanningApi.rejectMeal(userId, meal),

    onSuccess: () => {
      invalidateMealPlanningQueries(queryClient, { tenantId, mealSessionId });
    },
  });
};
