import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { invalidateSettlementConfirmationQueries } from "@/modules/settlement-confirmation/query/settlementConfirmation.invalidation";

export const invalidateSettlementQueries = async (
  queryClient: QueryClient,
  tenantId?: number,
  mealSessionId?: number,
) => {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlements.all(tenantId, mealSessionId),
    }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.settlements.summary(tenantId, mealSessionId),
    }),
    invalidateSettlementConfirmationQueries(queryClient, {
      tenantId,
      mealSessionId,
    }),
  ]);
};
