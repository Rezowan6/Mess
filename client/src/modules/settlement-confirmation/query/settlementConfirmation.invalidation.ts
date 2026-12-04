import type { QueryClient } from "@tanstack/react-query";

import { invalidateDerived } from "@/services/query/common.invalidation";
import { queryKeys } from "@/shared/constants/queryKeys";
import type { InvalidationContext } from "@/shared/types/invalidation.types";

export const invalidateSettlementConfirmationQueries = async (
  queryClient: QueryClient,
  { tenantId, mealSessionId }: InvalidationContext,
) => {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlementConfirmations.all(
        tenantId,
        mealSessionId,
      ),
    }),

    queryClient.invalidateQueries({
      queryKey: queryKeys.settlementConfirmations.my(tenantId, mealSessionId),
    }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlements.all(tenantId, mealSessionId),
    }),

    invalidateDerived(queryClient, {
      tenantId,
      mealSessionId,
    }),
  ]);
};
