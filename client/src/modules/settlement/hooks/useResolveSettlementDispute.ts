import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementApi } from "../api/settlement.api";
import { invalidateSettlementQueries } from "../query/settlement.invalidation";

export const useResolveSettlementDispute = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({
      id,
      outcome,
      reason,
    }: {
      id: string | number;
      outcome: "COMPLETED" | "CANCELLED";
      reason: string;
    }) => settlementApi.resolveDispute(id, { outcome, reason }),
    onSuccess: () => {
      void invalidateSettlementQueries(queryClient, tenantId, mealSessionId);
    },
  });
};
