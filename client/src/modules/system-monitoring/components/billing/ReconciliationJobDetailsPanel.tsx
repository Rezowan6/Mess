import { useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";
import { formatDateTime } from "@/shared/utils/time";

import {
  createIdempotencyKey,
  gatewayEventTimelineTone,
} from "../../configs/billing/billingStatus.config";
import { useBillingReconciliationJobDetails } from "../../hooks/billing/useBillingReconciliationJobDetails";
import { useRetryBillingJob } from "../../hooks/billing/useRetryBillingJob";
import { BillingActionConfirmModal } from "./BillingActionConfirmModal";
import { BillingDetailRow } from "./BillingDetailRow";
import { BillingStatusBadge } from "./BillingStatusBadge";

interface Props {
  jobId?: string;
  status?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ReconciliationJobDetailsPanel = ({
  jobId,
  status,
  isOpen,
  onClose,
}: Props) => {
  const [showRetry, setShowRetry] = useState(false);
  const { data, isPending, isError, refetch } =
    useBillingReconciliationJobDetails(jobId, status);
  const retryMutation = useRetryBillingJob();

  const canRetry =
    (data?.job.retryable && data?.allowedActions?.includes("retry")) ?? false;

  const handleRetry = (reason: string) => {
    if (!jobId) return;
    retryMutation.mutate(
      {
        jobId,
        payload: {
          reason,
          idempotencyKey: createIdempotencyKey(`retry-job-${jobId}`),
        },
      },
      {
        onSuccess: () => {
          setShowRetry(false);
          void refetch();
        },
      },
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Reconciliation job"
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            {canRetry ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowRetry(true)}
              >
                Retry job
              </Button>
            ) : null}
            <Button type="button" variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        }
      >
        {isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-theme-sm" />
            <Skeleton className="h-32 rounded-theme-sm" />
          </div>
        ) : null}

        {isError && !data ? (
          <ErrorState
            title="Failed to load job"
            description="Reconciliation job details could not be loaded."
            onRetry={() => void refetch()}
          />
        ) : null}

        {data ? (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <section>
              <dl>
                <BillingDetailRow label="Job ID" value={data.job.id} mono />
                <BillingDetailRow
                  label="Operation"
                  value={data.job.operationType}
                />
                <BillingDetailRow
                  label="Status"
                  value={
                    <BillingStatusBadge kind="job" value={data.job.status} />
                  }
                />
                <BillingDetailRow label="Tenant" value={data.job.tenantId} mono />
                <BillingDetailRow
                  label="Reference"
                  value={data.job.referenceId}
                  mono
                />
                <BillingDetailRow
                  label="Attempts"
                  value={`${data.job.attempts} / ${data.job.maxAttempts}`}
                />
                <BillingDetailRow
                  label="Requested by"
                  value={data.job.requestedBy}
                />
                <BillingDetailRow
                  label="Reason"
                  value={data.job.requestReason ?? "—"}
                />
                <BillingDetailRow
                  label="Next retry"
                  value={
                    data.job.nextRetryAt
                      ? formatDateTime(data.job.nextRetryAt)
                      : "—"
                  }
                />
                <BillingDetailRow
                  label="Lease expires"
                  value={
                    data.job.leaseExpiresAt
                      ? formatDateTime(data.job.leaseExpiresAt)
                      : "—"
                  }
                />
                <BillingDetailRow
                  label="Last error"
                  value={data.job.lastError ?? "—"}
                />
                <BillingDetailRow
                  label="Gateway evidence"
                  value={data.gatewayEvidenceSummary ?? "—"}
                />
              </dl>
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Processing history
              </h3>
              {data.processingHistory.length === 0 ? (
                <EmptyState
                  title="No history"
                  description="No processing attempts have been recorded for this job yet."
                />
              ) : (
                <Timeline>
                  {data.processingHistory.map((item) => (
                    <TimelineItem
                      key={`${item.attempt}-${item.timestamp}`}
                      tone={gatewayEventTimelineTone(item.status)}
                    >
                      <div className="rounded-theme-sm border border-theme-border-subtle bg-theme-neu-surface px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-theme-text">
                            Attempt {item.attempt}
                          </p>
                          <BillingStatusBadge
                            kind="job"
                            value={item.status}
                            size="xs"
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-theme-text-muted">
                          {formatDateTime(item.timestamp)}
                        </p>
                        {item.message ? (
                          <p className="mt-1 text-xs text-theme-text-secondary">
                            {item.message}
                          </p>
                        ) : null}
                      </div>
                    </TimelineItem>
                  ))}
                </Timeline>
              )}
            </section>
          </div>
        ) : null}
      </Modal>

      <BillingActionConfirmModal
        isOpen={showRetry}
        title="Retry reconciliation job"
        description="Only server-eligible jobs can be retried. Retry queues work; final status comes from job completion."
        confirmLabel="Queue retry"
        isLoading={retryMutation.isPending}
        onClose={() => setShowRetry(false)}
        onConfirm={handleRetry}
      />
    </>
  );
};
