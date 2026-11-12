import { useState } from "react";
import { Check, CheckCheck } from "lucide-react";

import { MealRequestApprovalJobProgressCard } from "../components/approval/MealRequestApprovalJobProgressCard";
import { AllPendingMealReqTable } from "../components/pending/AllPendingMealReqTable";
import { useApproveAllMealReq } from "../hooks/useApproveAllMealReq";
import { useApproveRangeMealReq } from "../hooks/useApproveRangeMealReq";
import { useAllPendingMealReq } from "../hooks/useAllPendingMealReq";
import { useMealRequestApprovalJobProgress } from "../hooks/useMealRequestApprovalJobProgress";
import { useRetryMealRequestApprovalJob } from "../hooks/useRetryMealRequestApprovalJob";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import type { IPageActionMenuItem } from "@/shared/components/navigation/pageActionMenu.types";
import { Button } from "@/shared/components/ui/Button/Button";
import { Input } from "@/shared/components/ui/Input";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type { ApiResponse } from "@/shared/types/api.types";
import { getLocalDate } from "@/shared/utils/date.utils";
import type { IMealRequestApprovalJobProgress } from "../types/mealRequest.types";

interface TrackedApprovalJob {
  jobId: number;
  tenantId: number | undefined;
  mealSessionId: number | undefined;
}

const isValidDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

export const AllPendingMealReqPage = () => {
  const { data, isPending, isError, refetch } = useAllPendingMealReq();
  const approveAllMutation = useApproveAllMealReq();
  const approveRangeMutation = useApproveRangeMealReq();
  const retryMutation = useRetryMealRequestApprovalJob();
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);
  const [trackedJob, setTrackedJob] = useState<TrackedApprovalJob | null>(
    null,
  );
  const [fromDate, setFromDate] = useState(() => getLocalDate());
  const [toDate, setToDate] = useState(() => getLocalDate());

  const requests = data?.data ?? [];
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
  const isApprovalBlocked =
    approveAllMutation.isPending ||
    approveRangeMutation.isPending ||
    retryMutation.isPending ||
    isJobActive;
  const isDateRangeValid =
    isValidDate(fromDate) && isValidDate(toDate) && fromDate <= toDate;

  const requestApproval = (
    title: string,
    description: string,
    submit: () => Promise<ApiResponse<IMealRequestApprovalJobProgress>>,
  ) => {
    openConfirm({
      title,
      message: (
        <p>
          {description} The request will be queued as a background job. You can
          follow its progress on this page.
        </p>
      ),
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
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleApproveAll = (scope: "today" | "eligible") => {
    const isToday = scope === "today";

    requestApproval(
      isToday
        ? "Queue Today's Meal Request Approvals"
        : "Queue Eligible Meal Request Approvals",
      isToday
        ? "Queue approval for pending meal requests dated today?"
        : "Queue approval for eligible pending meal requests up to today?",
      () => approveAllMutation.mutateAsync({ scope }),
    );
  };

  const handleApproveRange = () => {
    if (!isDateRangeValid || isApprovalBlocked) {
      return;
    }

    requestApproval(
      "Queue Date-Range Meal Request Approvals",
      `Queue approval for pending meal requests from ${fromDate} through ${toDate}?`,
      () =>
        approveRangeMutation.mutateAsync({
          fromDate,
          toDate,
        }),
    );
  };

  const handleRetry = () => {
    if (jobId === null || jobStatus !== "failed" || retryMutation.isPending) {
      return;
    }

    retryMutation.reset();
    retryMutation.mutate(jobId);
  };

  const items: IPageActionMenuItem[] = [
    {
      label: "Approve All Eligible",
      icon: CheckCheck,
      onClick: () => handleApproveAll("eligible"),
      disabled: isApprovalBlocked,
    },
    {
      label: "Approve Today",
      icon: Check,
      onClick: () => handleApproveAll("today"),
      disabled: isApprovalBlocked,
    },
  ];

  return (
    <ManagementPage
      title="All Pending Meal Requests"
      description="Review, approve, reject, and manage pending meal requests from all members."
      action={<PageActionMenu items={items} />}
    >
      <div className="space-y-5">
        {jobId !== null && (
          <MealRequestApprovalJobProgressCard
            jobId={jobId}
            query={approvalJobQuery}
            onRetry={handleRetry}
            isRetryPending={retryMutation.isPending}
            isRetryError={retryMutation.isError}
          />
        )}

        <section className="space-y-4 rounded-theme-xl border border-theme-border bg-theme-surface p-4 shadow-theme-sm sm:p-5">
          <div>
            <h2 className="font-semibold text-theme-text">
              Approve requests by date range
            </h2>
            <p className="mt-1 text-sm text-theme-text-muted">
              Queue approval for pending requests within an inclusive date
              range.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="approval-from-date"
              type="date"
              label="From date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.currentTarget.value)}
            />
            <Input
              id="approval-to-date"
              type="date"
              label="To date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.currentTarget.value)}
            />
          </div>

          {!isDateRangeValid && (
            <p role="alert" className="text-sm text-theme-danger">
              Enter valid dates and ensure the from date is not after the to
              date.
            </p>
          )}

          <Button
            variant="secondary"
            disabled={!isDateRangeValid || isApprovalBlocked}
            onClick={handleApproveRange}
          >
            Queue date-range approvals
          </Button>
        </section>

        {isError ? (
          <ErrorState
            title="Failed to Load Meal Requests"
            description="Unable to load pending meal requests. Please try again."
            onRetry={() => void refetch()}
          />
        ) : !isPending && requests.length === 0 ? (
          <EmptyState
            title="No Pending Meal Requests"
            description="There are currently no pending meal requests to review."
          />
        ) : (
          <AllPendingMealReqTable requests={requests} isPending={isPending} />
        )}
      </div>
    </ManagementPage>
  );
};
