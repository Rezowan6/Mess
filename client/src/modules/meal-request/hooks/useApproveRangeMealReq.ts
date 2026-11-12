import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type { ApiResponse } from "@/shared/types/api.types";
import { mealRequestApi } from "../api/mealRequest.api";
import { invalidateMealRequestQueries } from "../query/mealRequest.invalidation";
import type {
  IApproveRangeMealRequestPayload,
  IMealRequestApprovalJobProgress,
} from "../types/mealRequest.types";

export type ApproveRangeMealReqVariables = IApproveRangeMealRequestPayload & {
  idempotencyKey?: string;
};

export const useApproveRangeMealReq = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({ idempotencyKey, ...payload }: ApproveRangeMealReqVariables) =>
      mealRequestApi.approveRangeMealReq(
        payload,
        idempotencyKey ? { idempotencyKey } : undefined,
      ),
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
