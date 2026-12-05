import { AlertCircle, RefreshCw, RotateCcw } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";

import { Badge } from "@/shared/components/ui/Badge/Badge";
import type { IBadgeVariant } from "@/shared/components/ui/Badge/badge.types";
import { Button } from "@/shared/components/ui/Button/Button";
import type { ApiResponse } from "@/shared/types/api.types";
import type { IMealRequestApprovalJobProgress } from "../../types/mealRequest.types";

interface Props {
  jobId: number;
  query: UseQueryResult<ApiResponse<IMealRequestApprovalJobProgress>, Error>;
  onRetry: () => void;
  isRetryPending: boolean;
  isRetryError: boolean;
}

const statusVariants: Record<
  IMealRequestApprovalJobProgress["status"],
  IBadgeVariant
> = {
  pending: "warning",
  processing: "info",
  completed: "success",
  failed: "error",
};

export const MealRequestApprovalJobProgressCard = ({
  jobId,
  query,
  onRetry,
  isRetryPending,
  isRetryError,
}: Props) => {
  const progress = query.data?.data;
  const percent = progress
    ? Math.min(100, Math.max(0, progress.progressPercent))
    : 0;

  return (
    <section
      aria-labelledby={`approval-job-${jobId}-title`}
      className="space-y-4 rounded-theme-xl border border-theme-border bg-theme-surface p-4 shadow-theme-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id={`approval-job-${jobId}-title`}
            className="font-semibold text-theme-text"
          >
            Meal request approval job
          </h2>
          <p className="text-xs text-theme-text-muted">Job #{jobId}</p>
        </div>

        {progress && (
          <Badge variant={statusVariants[progress.status]} size="sm">
            {progress.status}
          </Badge>
        )}
      </div>

      {!progress && query.isPending && (
        <p role="status" className="text-sm text-theme-text-muted">
          Loading approval progress…
        </p>
      )}

      {query.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-theme-lg bg-theme-danger-soft p-3 text-sm text-theme-danger"
        >
          <span>
            <AlertCircle className="mr-2 inline size-4" aria-hidden="true" />
            Unable to refresh approval progress. The job status is not assumed
            to be complete.
          </span>
          <Button
            variant="outline"
            className="min-h-9 px-3 py-1 text-xs"
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh status
          </Button>
        </div>
      )}

      {progress && (
        <>
          {(progress.status === "pending" ||
            progress.status === "processing") &&
            progress.totalCount === 0 && (
              <p role="status" className="text-sm text-theme-text-muted">
                Approval job accepted; the worker is discovering pending
                requests.
              </p>
            )}
          {progress.status === "pending" && progress.totalCount > 0 && (
            <p role="status" className="text-sm text-theme-text-muted">
              Approval job accepted and waiting for a worker.
            </p>
          )}
          {progress.status === "processing" && (
            <p role="status" className="text-sm text-theme-text-muted">
              Approval requests are being processed in the background.
            </p>
          )}

          <div className="space-y-2">
            <div
              role="progressbar"
              aria-label="Meal request approval progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2 w-full overflow-hidden rounded-full bg-theme-surface-sunken"
            >
              <div
                className="h-full rounded-full bg-theme-success-gradient transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="text-xs text-theme-text-muted">
              {percent}% · {progress.processedCount} processed of{" "}
              {progress.totalCount} discovered
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-theme-text-muted">Approved</dt>
              <dd className="font-semibold text-theme-text">
                {progress.approvedCount}
              </dd>
            </div>
            <div>
              <dt className="text-theme-text-muted">Skipped</dt>
              <dd className="font-semibold text-theme-text">
                {progress.skippedCount}
              </dd>
            </div>
            <div>
              <dt className="text-theme-text-muted">Failed</dt>
              <dd className="font-semibold text-theme-text">
                {progress.failedCount}
              </dd>
            </div>
            <div>
              <dt className="text-theme-text-muted">Last updated</dt>
              <dd className="font-semibold text-theme-text">
                {progress.lastHeartbeatAt
                  ? new Date(progress.lastHeartbeatAt).toLocaleTimeString()
                  : "Not started"}
              </dd>
            </div>
          </dl>

          {progress.status === "completed" && (
            <p role="status" className="text-sm font-medium text-theme-success">
              {progress.totalCount === 0
                ? "No pending requests were found."
                : "Approval processing is complete."}
            </p>
          )}

          {progress.status === "failed" && (
            <div
              role="alert"
              className="space-y-2 rounded-theme-lg bg-theme-danger-soft p-3 text-sm text-theme-danger"
            >
              <p>
                This approval job failed. You can retry the same job; completed
                work will not be submitted as a new job.
              </p>
              {progress.lastError && (
                <div className="space-y-1">
                  <p>{progress.lastError}</p>

                  {progress.errorCategory && (
                    <p className="text-xs">
                      Category: {progress.errorCategory}
                    </p>
                  )}

                  {progress.errorCode && (
                    <p className="text-xs">Error code: {progress.errorCode}</p>
                  )}

                  {progress.diagnosticRef && (
                    <p className="text-xs">
                      Reference: {progress.diagnosticRef}
                    </p>
                  )}
                </div>
              )}
              {isRetryError && (
                <p>The retry request was not accepted. You can try again.</p>
              )}
              <Button
                variant="error"
                leftIcon={<RotateCcw />}
                loading={isRetryPending}
                onClick={onRetry}
              >
                Retry approval job
              </Button>
            </div>
          )}

          {progress.status === "processing" && query.isFetching && (
            <p className="text-xs text-theme-text-muted" aria-live="polite">
              <RefreshCw className="mr-1 inline size-3 animate-spin" />
              Refreshing progress
            </p>
          )}
        </>
      )}
    </section>
  );
};
