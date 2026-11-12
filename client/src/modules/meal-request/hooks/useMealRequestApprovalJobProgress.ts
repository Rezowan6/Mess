import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { mealRequestApi } from "../api/mealRequest.api";
import { invalidateMealRequestApprovalQueries } from "../query/mealRequest.invalidation";

export const useMealRequestApprovalJobProgress = (jobId: number | null) => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const query = useQuery({
    queryKey: queryKeys.mealRequests.approvalJob({
      tenantId,
      mealSessionId,
      jobId,
    }),
    queryFn: () => {
      if (jobId === null) {
        throw new Error("An approval job id is required.");
      }

      return mealRequestApi.getApprovalJobProgress(jobId);
    },
    enabled:
      tenantId !== undefined &&
      mealSessionId !== undefined &&
      jobId !== null,
    refetchInterval: (currentQuery) => {
      const status = currentQuery.state.data?.data.status;
      return status === "pending" || status === "processing" ? 2000 : false;
    },
    refetchIntervalInBackground: false,
  });

  const status = query.data?.data.status;

  useEffect(() => {
    if (
      tenantId === undefined ||
      mealSessionId === undefined ||
      (status !== "completed" && status !== "failed")
    ) {
      return;
    }

    invalidateMealRequestApprovalQueries(queryClient, {
      tenantId,
      mealSessionId,
    });
  }, [jobId, mealSessionId, queryClient, status, tenantId]);

  return query;
};
