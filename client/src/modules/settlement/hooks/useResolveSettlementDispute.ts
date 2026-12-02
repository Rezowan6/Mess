import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import { invalidateSettlementQueries } from "../query/settlement.invalidation";
import type { SettlementResolutionOutcome } from "../types/settlement.types";

export const useResolveSettlementDispute = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({
      id,
      outcome,
      reason,
      reference,
    }: {
      id: string | number;
      outcome: SettlementResolutionOutcome;
      reason: string;
      reference?: string;
    }) =>
      settlementApi.resolveDispute(id, {
        outcome,
        reason,
        ...(reference && { reference }),
      }),
    onSuccess: () => {
      void invalidateSettlementQueries(queryClient, tenantId, mealSessionId);
    },
  });
};
