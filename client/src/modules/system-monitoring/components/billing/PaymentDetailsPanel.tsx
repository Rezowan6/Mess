import { useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";
import { formatDateTime } from "@/shared/utils/time";

import {
  BILLING_GATEWAY_LABEL,
  createIdempotencyKey,
  gatewayEventTimelineTone,
} from "../../configs/billing/billingStatus.config";
import { useBillingPaymentDetails } from "../../hooks/billing/useBillingPaymentDetails";
import { useReconcilePayment } from "../../hooks/billing/useReconcilePayment";
import { BillingActionConfirmModal } from "./BillingActionConfirmModal";
import { BillingAmount } from "./BillingAmount";
import { BillingDetailRow } from "./BillingDetailRow";
import { BillingStatusBadge } from "./BillingStatusBadge";

interface Props {
  paymentId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const PaymentDetailsPanel = ({ paymentId, isOpen, onClose }: Props) => {
  const [showReconcile, setShowReconcile] = useState(false);
  const { data, isPending, isError, refetch } =
    useBillingPaymentDetails(paymentId);
  const reconcileMutation = useReconcilePayment();

  const canReconcile = data?.allowedActions?.includes("reconcile") ?? false;

  const handleReconcile = (reason: string) => {
    if (!paymentId) return;
    reconcileMutation.mutate(
      {
        paymentId,
        payload: {
          reason,
          idempotencyKey: createIdempotencyKey(`reconcile-${paymentId}`),
        },
      },
      {
        onSuccess: () => {
          setShowReconcile(false);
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
        title="Payment details"
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            {canReconcile ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowReconcile(true)}
              >
                Reconcile / re-verify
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
            <Skeleton className="h-40 rounded-theme-sm" />
          </div>
        ) : null}

        {isError && !data ? (
          <ErrorState
            title="Failed to load payment"
            description="Payment diagnostics could not be loaded."
            onRetry={() => void refetch()}
          />
        ) : null}

        {data ? (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Summary
              </h3>
              <dl>
                <BillingDetailRow label="Payment ID" value={data.payment.id} mono />
                <BillingDetailRow
                  label="Tenant"
                  value={`${data.payment.tenantName} (${data.payment.tenantId})`}
                />
                <BillingDetailRow
                  label="Status"
                  value={
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <BillingStatusBadge
                        kind="payment"
                        value={data.payment.status}
                      />
                      {data.payment.needsAttention ? (
                        <Badge variant="error" size="xs">
                          Attention
                        </Badge>
                      ) : null}
                    </div>
                  }
                />
                <BillingDetailRow
                  label="Amount"
                  value={<BillingAmount amount={data.payment.amount} />}
                />
                <BillingDetailRow
                  label="Gateway"
                  value={
                    BILLING_GATEWAY_LABEL[data.payment.gateway] ??
                    data.payment.gateway
                  }
                />
                <BillingDetailRow
                  label="Gateway payment ID"
                  value={data.payment.gatewayPaymentId ?? "—"}
                  mono
                />
                <BillingDetailRow
                  label="Transaction ID"
                  value={data.payment.transactionId ?? "—"}
                  mono
                />
                <BillingDetailRow
                  label="Created"
                  value={formatDateTime(data.payment.createdAt)}
                />
                <BillingDetailRow
                  label="Paid at"
                  value={
                    data.payment.paidAt
                      ? formatDateTime(data.payment.paidAt)
                      : "—"
                  }
                />
                <BillingDetailRow
                  label="Linked subscription"
                  value={data.subscriptionId ?? "—"}
                  mono
                />
              </dl>
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Gateway verification
              </h3>
              {data.gatewayVerification ? (
                <dl>
                  <BillingDetailRow
                    label="Status"
                    value={data.gatewayVerification.status}
                  />
                  <BillingDetailRow
                    label="Verified at"
                    value={
                      data.gatewayVerification.verifiedAt
                        ? formatDateTime(data.gatewayVerification.verifiedAt)
                        : "—"
                    }
                  />
                  <BillingDetailRow
                    label="Message"
                    value={data.gatewayVerification.message ?? "—"}
                  />
                </dl>
              ) : (
                <EmptyState
                  title="No verification summary"
                  description="Server has not returned a sanitized gateway verification summary yet."
                />
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Callback / gateway events
              </h3>
              {data.callbackEvents.length === 0 ? (
                <EmptyState
                  title="No callback events"
                  description="No sanitized gateway callback events are available for this payment."
                />
              ) : (
                <Timeline>
                  {data.callbackEvents.map((event, index) => (
                    <TimelineItem
                      key={`${event.eventType}-${event.timestamp}-${index}`}
                      tone={gatewayEventTimelineTone(event.status)}
                    >
                      <div className="rounded-theme-sm border border-theme-border-subtle bg-theme-neu-surface px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-theme-text">
                            {event.eventType}
                          </p>
                          <span className="text-[11px] text-theme-text-muted">
                            {formatDateTime(event.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-theme-text-secondary">
                          Status: {event.status}
                        </p>
                        {event.message ? (
                          <p className="mt-1 text-xs text-theme-text-muted">
                            {event.message}
                          </p>
                        ) : null}
                      </div>
                    </TimelineItem>
                  ))}
                </Timeline>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Reconciliation attempts
              </h3>
              {data.reconciliationAttempts.length === 0 ? (
                <EmptyState
                  title="No reconciliation attempts"
                  description="No prior reconciliation jobs are linked to this payment."
                />
              ) : (
                <Timeline>
                  {data.reconciliationAttempts.map((attempt) => (
                    <TimelineItem
                      key={attempt.jobId}
                      tone={gatewayEventTimelineTone(attempt.status)}
                    >
                      <div className="rounded-theme-sm border border-theme-border-subtle bg-theme-neu-surface px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-mono text-xs text-theme-info">
                            {attempt.jobId}
                          </p>
                          <BillingStatusBadge
                            kind="job"
                            value={attempt.status}
                            size="xs"
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-theme-text-muted">
                          {formatDateTime(attempt.attemptedAt)}
                        </p>
                        {attempt.message ? (
                          <p className="mt-1 text-xs text-theme-text-secondary">
                            {attempt.message}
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
        isOpen={showReconcile}
        title="Reconcile payment"
        description="Re-query the payment gateway and process eligible reconciliation. Only server-allowed actions are available."
        confirmLabel="Queue reconcile"
        isLoading={reconcileMutation.isPending}
        onClose={() => setShowReconcile(false)}
        onConfirm={handleReconcile}
      />
    </>
  );
};
