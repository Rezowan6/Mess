import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementConfirmationApi } from "../api/settlementConfirmation.api";
import type {
  ISettlementConfirmationActionPayload,
  SettlementConfirmationActionType,
} from "../types/settlementConfirmation.types";
import { invalidateSettlementConfirmationQueries } from "../query/settlementConfirmation.invalidation";

interface ISettlementConfirmationActionMutationInput {
  settlementId: string | number;
  action: SettlementConfirmationActionType;
  payload: ISettlementConfirmationActionPayload;
}

export const useSubmitSettlementConfirmationAction = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: async ({
      settlementId,
      action,
      payload,
    }: ISettlementConfirmationActionMutationInput) => {
      switch (action) {
        case "mark-paid":
          return settlementConfirmationApi.markPaid(settlementId, payload);
        case "confirm-received":
          return settlementConfirmationApi.confirmReceived(
            settlementId,
            payload,
          );
        case "approve-manager-payment":
          return settlementConfirmationApi.approveManagerPayment(
            settlementId,
            payload,
          );
        case "reject":
          return settlementConfirmationApi.reject(settlementId, payload);
        case "dispute":
          return settlementConfirmationApi.dispute(settlementId, payload);
        default:
          throw new Error(
            `Unsupported settlement confirmation action: ${String(action)}`,
          );
      }
    },
    onSuccess: async () => {
      await invalidateSettlementConfirmationQueries(queryClient, {
        tenantId,
        mealSessionId,
      });
    },
  });
};
