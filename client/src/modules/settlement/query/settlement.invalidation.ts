import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { invalidateDerived } from "@/services/query/common.invalidation";

export const invalidateSettlementQueries = (
  queryClient: QueryClient,
  tenantId?: number,
  mealSessionId?: number,
) => {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlements.all(tenantId, mealSessionId),
    }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlements.summary(tenantId, mealSessionId),
    }),
    invalidateDerived(queryClient, {
      tenantId,
      mealSessionId,
    }),
  ]);
};
