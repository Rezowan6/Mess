import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import { invalidateSettlementQueries } from "../query/settlement.invalidation";
import { createSettlementIdempotencyKey } from "../utils/settlement.idempotency";

export const useCreateNewSettlementAttempt = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: (settlementId: string | number) =>
      settlementApi.createNewAttempt(settlementId, {
        idempotencyKey: createSettlementIdempotencyKey(
          `new-attempt:${settlementId}`,
        ),
      }),

    onSuccess: () => {
      void invalidateSettlementQueries(queryClient, tenantId, mealSessionId);
    },
  });
};
