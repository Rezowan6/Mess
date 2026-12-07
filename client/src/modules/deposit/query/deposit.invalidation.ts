import type { QueryClient } from "@tanstack/react-query";

import { invalidateDerived } from "@/services/query/common.invalidation";
import { queryKeys } from "@/shared/constants/queryKeys";
import type { InvalidationContext } from "@/shared/types/invalidation.types";
import type { IDeposit } from "../types/deposit.types";

export const invalidateDepositQueries = (
  queryClient: QueryClient,
  { tenantId, mealSessionId }: InvalidationContext,
) => {
  queryClient.setQueryData<IDeposit[]>(
    queryKeys.deposits.memberSummary(tenantId, mealSessionId),
    [],
  );
  queryClient.invalidateQueries({
    queryKey: queryKeys.deposits.all(tenantId, mealSessionId),
  });

  invalidateDerived(queryClient, {
    tenantId,
    mealSessionId,
  });
};
