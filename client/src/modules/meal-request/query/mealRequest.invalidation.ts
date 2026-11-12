import type { QueryClient } from "@tanstack/react-query";

import { invalidateMealEntriesQueries } from "@/modules/meal-entry/query/mealEntry.invalidation";
import { invalidateMealPlanningQueries } from "@/modules/meal-planning/query/mealPlanning.invalidation";

import { queryKeys } from "@/shared/constants/queryKeys";
import type { InvalidationContext } from "@/shared/types/invalidation.types";

export const invalidateMealRequestQueries = (
  queryClient: QueryClient,
  { tenantId, mealSessionId }: InvalidationContext,
) => {
  invalidateMealPlanningQueries(queryClient, { tenantId, mealSessionId });

  queryClient.invalidateQueries({
    queryKey: queryKeys.mealRequests.all({ tenantId, mealSessionId }),
  });
};

export const invalidateMealRequestApprovalQueries = (
  queryClient: QueryClient,
  context: InvalidationContext,
) => {
  invalidateMealRequestQueries(queryClient, context);
  invalidateMealEntriesQueries(queryClient, context);
};
