import { useState, type ReactNode } from "react";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useConfirmStore } from "@/shared/store/confirm.store";
import type { ApiResponse } from "@/shared/types/api.types";

import type { IMealRequestApprovalJobProgress } from "../types/mealRequest.types";
import { useApproveAllMealReq } from "./useApproveAllMealReq";
import { useApproveRangeMealReq } from "./useApproveRangeMealReq";
import { useMealRequestApprovalJobProgress } from "./useMealRequestApprovalJobProgress";
import { useRetryMealRequestApprovalJob } from "./useRetryMealRequestApprovalJob";

interface TrackedApprovalJob {
  jobId: number;
  tenantId: number | undefined;
  mealSessionId: number | undefined;
}

interface QueueContent {
  title: string;
  message: ReactNode;
}

interface QueueOptions extends QueueContent {
  submit: () => Promise<ApiResponse<IMealRequestApprovalJobProgress>>;
  /** Runs after the job is queued, for example to close a modal */
  onQueued?: () => void;
}

export const useMealRequestApproval = () => {
  const approveAllMutation = useApproveAllMealReq();
  const approveRangeMutation = useApproveRangeMealReq();
  const retryMutation = useRetryMealRequestApprovalJob();

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);

  const [trackedJob, setTrackedJob] = useState<TrackedApprovalJob | null>(null);

  // A job that belongs to another mess or session is never shown
  const jobId =
    trackedJob !== null &&
    trackedJob.tenantId === tenantId &&
    trackedJob.mealSessionId === mealSessionId
      ? trackedJob.jobId
      : null;

  const approvalJobQuery = useMealRequestApprovalJobProgress(jobId);
  const jobStatus = approvalJobQuery.data?.data.status;

  const isJobActive =
    jobId !== null &&
    (approvalJobQuery.isPending ||
      approvalJobQuery.isError ||
      jobStatus === "pending" ||
      jobStatus === "processing");

  const isBlocked =
    approveAllMutation.isPending ||
    approveRangeMutation.isPending ||
    retryMutation.isPending ||
    isJobActive;

  const queueApproval = ({
    title,
    message,
    submit,
    onQueued,
  }: QueueOptions) => {
    if (isBlocked) return;

    openConfirm({
      title,
      message,
      confirmText: "Queue approval job",
      onConfirm: async () => {
        setLoading(true);

        try {
          const response = await submit();

          setTrackedJob({
            jobId: response.data.jobId,
            tenantId,
            mealSessionId,
          });

          onQueued?.();
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const queueScopeApproval = (
    scope: "today" | "eligible",
    content: QueueContent,
  ) =>
    queueApproval({
      ...content,
      submit: () => approveAllMutation.mutateAsync({ scope }),
    });

  const queueRangeApproval = (
    range: { fromDate: string; toDate: string },
    content: QueueContent & { onQueued?: () => void },
  ) =>
    queueApproval({
      ...content,
      submit: () => approveRangeMutation.mutateAsync(range),
    });

  const retry = () => {
    if (jobId === null || jobStatus !== "failed" || retryMutation.isPending) {
      return;
    }

    retryMutation.reset();
    retryMutation.mutate(jobId);
  };

  return {
    jobId,
    approvalJobQuery,
    isBlocked,
    queueScopeApproval,
    queueRangeApproval,
    retry,
    isRetryPending: retryMutation.isPending,
    isRetryError: retryMutation.isError,
  };
};
