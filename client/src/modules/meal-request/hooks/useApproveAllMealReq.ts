import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type { ApiResponse } from "@/shared/types/api.types";
import { mealRequestApi } from "../api/mealRequest.api";
import { invalidateMealRequestQueries } from "../query/mealRequest.invalidation";
import { queryKeys } from "@/shared/constants/queryKeys";
import type { IMealRequestApprovalJobProgress } from "../types/mealRequest.types";

export type ApproveAllMealReqScope = "today" | "eligible";

export interface ApproveAllMealReqVariables {
  scope: ApproveAllMealReqScope;
  idempotencyKey?: string;
}

export const useApproveAllMealReq = () => {
  const queryClient = useQueryClient();

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({ scope, idempotencyKey }: ApproveAllMealReqVariables) => {
      const options = idempotencyKey ? { idempotencyKey } : undefined;

      if (scope === "today") {
        return mealRequestApi.approveAllPendingMealReq(options);
      }

      return mealRequestApi.approveAllEligibleMealReq(options);
    },

    retry: false,

    onSuccess: (response: ApiResponse<IMealRequestApprovalJobProgress>) => {
      if (tenantId !== undefined && mealSessionId !== undefined) {
        queryClient.setQueryData(
          queryKeys.mealRequests.approvalJob({
            tenantId,
            mealSessionId,
            jobId: response.data.jobId,
          }),
          response,
        );
      }

      invalidateMealRequestQueries(queryClient, {
        tenantId,
        mealSessionId,
      });
    },
  });
};
