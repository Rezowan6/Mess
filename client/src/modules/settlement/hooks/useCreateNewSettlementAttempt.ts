import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import { invalidateSettlementQueries } from "../query/settlement.invalidation";

export const useCreateNewSettlementAttempt = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({
      settlementId,
      idempotencyKey,
    }: {
      settlementId: string | number;
      idempotencyKey: string;
    }) =>
      settlementApi.createNewAttempt(settlementId, {
        idempotencyKey,
      }),

    onSuccess: () => {
      void invalidateSettlementQueries(queryClient, tenantId, mealSessionId);
    },
  });
};
