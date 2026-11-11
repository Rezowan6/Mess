import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { mealRequestApi } from "../api/mealRequest.api";
import { invalidateMealRequestQueries } from "../query/mealRequest.invalidation";

export type ApproveAllMealReqScope = "today" | "eligible";

export const useApproveAllMealReq = () => {
  const queryClient = useQueryClient();

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: (scope: ApproveAllMealReqScope) => {
      if (scope === "today") {
        return mealRequestApi.approveAllPendingMealReq();
      }

      return mealRequestApi.approveAllEligibleMealReq();
    },

    onSuccess: () => {
      invalidateMealRequestQueries(queryClient, {
        tenantId,
        mealSessionId,
      });
    },
  });
};
