import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { mealRequestApi } from "../api/mealRequest.api";
import { invalidateMealRequestApprovalQueries } from "../query/mealRequest.invalidation";

export const useApprovedMealReq = () => {
  const queryClient = useQueryClient();

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: (id: number) => mealRequestApi.approvedPendingMealReq(id),

    onSuccess: () => {
      invalidateMealRequestApprovalQueries(queryClient, {
        tenantId,
        mealSessionId,
      });
    },
  });
};
