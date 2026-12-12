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
  BILLING_CHANGE_TYPE_LABEL,
  createIdempotencyKey,
} from "../../configs/billing/billingStatus.config";
import { useBillingSubscriptionDiagnostics } from "../../hooks/billing/useBillingSubscriptionDiagnostics";
import { useRetrySubscriptionActivation } from "../../hooks/billing/useRetrySubscriptionActivation";
import { BillingActionConfirmModal } from "./BillingActionConfirmModal";
import { BillingAmount } from "./BillingAmount";
import { BillingDetailRow } from "./BillingDetailRow";
import { BillingStatusBadge } from "./BillingStatusBadge";

interface Props {
  subscriptionId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const SubscriptionDiagnosticsPanel = ({
  subscriptionId,
  isOpen,
  onClose,
}: Props) => {
  const [showRetry, setShowRetry] = useState(false);
  const { data, isPending, isError, refetch } =
    useBillingSubscriptionDiagnostics(subscriptionId);
  const retryMutation = useRetrySubscriptionActivation();

  const canRetry =
    data?.allowedActions?.includes("retry-activation") ?? false;

  const handleRetry = (reason: string) => {
    if (!subscriptionId) return;
    retryMutation.mutate(
      {
        subscriptionId,
        payload: {
          reason,
          idempotencyKey: createIdempotencyKey(
            `retry-activation-${subscriptionId}`,
          ),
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
        title="Subscription diagnostics"
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            {canRetry ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowRetry(true)}
              >
                Retry activation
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
            title="Failed to load diagnostics"
            description="Subscription diagnostics could not be loaded."
            onRetry={() => void refetch()}
          />
        ) : null}

        {data ? (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Subscription
              </h3>
              <dl>
                <BillingDetailRow
                  label="Subscription ID"
                  value={data.subscription.id}
                  mono
                />
                <BillingDetailRow
                  label="Tenant"
                  value={`${data.subscription.tenantName} (${data.subscription.tenantId})`}
                />
                <BillingDetailRow
                  label="Status"
                  value={
                    <BillingStatusBadge
                      kind="subscription"
                      value={data.subscription.status}
                    />
                  }
                />
                <BillingDetailRow
                  label="Lifecycle"
                  value={data.lifecycleStatus}
                />
                <BillingDetailRow
                  label="Active"
                  value={data.isActive ? "Yes" : "No"}
                />
                <BillingDetailRow
                  label="Plan"
                  value={data.subscription.planName}
                />
                <BillingDetailRow
                  label="Change type"
                  value={
                    BILLING_CHANGE_TYPE_LABEL[data.subscription.changeType] ??
                    data.subscription.changeType
                  }
                />
                <BillingDetailRow
                  label="Amount"
                  value={<BillingAmount amount={data.subscription.amount} />}
                />
                <BillingDetailRow
                  label="Period"
                  value={`${formatDateTime(data.subscription.startDate)} → ${formatDateTime(data.subscription.endDate)}`}
                />
                <BillingDetailRow
                  label="Replaces"
                  value={data.subscription.replacesSubscriptionId ?? "—"}
                  mono
                />
              </dl>
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Linked payments
              </h3>
              {data.linkedPayments.length === 0 ? (
                <EmptyState
                  title="No linked payments"
                  description="No payment records are linked to this subscription."
                />
              ) : (
                <Timeline>
                  {data.linkedPayments.map((payment) => (
                    <TimelineItem key={payment.id} tone="info">
                      <div className="rounded-theme-sm border border-theme-border-subtle bg-theme-neu-surface px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-mono text-xs text-theme-info">
                            {payment.id}
                          </p>
                          <BillingStatusBadge
                            kind="payment"
                            value={payment.status}
                            size="xs"
                          />
                        </div>
                        <p className="mt-1 text-sm text-theme-text">
                          <BillingAmount amount={payment.amount} />
                        </p>
                        {payment.gatewayVerificationStatus ? (
                          <p className="mt-1 text-xs text-theme-text-muted">
                            Gateway: {payment.gatewayVerificationStatus}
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
                Required plan features
              </h3>
              {data.requiredPlanFeatures.length === 0 ? (
                <p className="text-sm text-theme-text-muted">None listed</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {data.requiredPlanFeatures.map((feature) => (
                    <Badge key={feature} variant="neutral" size="sm">
                      {feature}
                    </Badge>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold text-theme-text">
                Module access snapshot
              </h3>
              {data.moduleAccessSnapshot.length === 0 ? (
                <EmptyState
                  title="No module snapshot"
                  description="Server did not return module access diagnostics for this subscription."
                />
              ) : (
                <div className="space-y-2">
                  {data.moduleAccessSnapshot.map((module) => (
                    <div
                      key={module.moduleKey}
                      className="rounded-theme-sm border border-theme-border-subtle px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-theme-text">
                          {module.moduleKey}
                        </p>
                        <Badge
                          variant={module.hasAccess ? "success" : "error"}
                          size="xs"
                        >
                          {module.hasAccess ? "Allowed" : "Blocked"}
                        </Badge>
                      </div>
                      {module.denialReason ? (
                        <p className="mt-1 text-xs text-theme-text-muted">
                          {module.denialReason}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </Modal>

      <BillingActionConfirmModal
        isOpen={showRetry}
        title="Retry subscription activation"
        description="Queue activation only when payment SUCCESS evidence is verified on the server. Client cannot force ACTIVE."
        confirmLabel="Queue activation retry"
        isLoading={retryMutation.isPending}
        onClose={() => setShowRetry(false)}
        onConfirm={handleRetry}
      />
    </>
  );
};
