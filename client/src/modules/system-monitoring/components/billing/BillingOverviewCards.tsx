import { useNavigate } from "react-router-dom";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { SummaryStat, neuCardClass } from "@/shared/components/ui/SummaryStat";
import { ROUTES } from "@/shared/constants/routes";
import { formatDateTime } from "@/shared/utils/time";
import { cn } from "@/shared/utils/cn";

import { BILLING_OVERVIEW_STAT_META } from "../../configs/billing/billingStatus.config";
import { useBillingOverview } from "../../hooks/billing/useBillingOverview";
import type { BillingOverview } from "../../types/billingMonitoring.types";

const overviewValue = (overview: BillingOverview, key: string): number => {
  const value = overview[key as keyof BillingOverview];
  return typeof value === "number" ? value : 0;
};

export const BillingOverviewCards = () => {
  const navigate = useNavigate();
  const { data, isPending, isError, isFetching, refetch, dataUpdatedAt } =
    useBillingOverview();

  if (isPending) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-theme-sm" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Failed to load billing overview"
        description="Billing monitoring summary could not be loaded. Check connectivity and try again."
        onRetry={() => void refetch()}
      />
    );
  }

  const overview = data;
  const updatedLabel = dataUpdatedAt
    ? formatDateTime(new Date(dataUpdatedAt).toISOString())
    : null;

  const handleStatClick = (target: string, filter?: Record<string, unknown>) => {
    const params = new URLSearchParams();
    if (filter?.status) params.set("status", String(filter.status));
    if (filter?.needsAttention) params.set("needsAttention", "true");

    const base =
      target === "payments"
        ? ROUTES.SYSTEM_MONITORING_BILLING_PAYMENTS
        : target === "subscriptions"
          ? ROUTES.SYSTEM_MONITORING_BILLING_SUBSCRIPTIONS
          : target === "jobs"
            ? ROUTES.SYSTEM_MONITORING_BILLING_JOBS
            : ROUTES.SYSTEM_MONITORING_BILLING;

    const qs = params.toString();
    navigate(qs ? `${base}?${qs}` : base);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-theme-text-muted">
        <span>
          {isFetching ? "Refreshing…" : "Billing snapshot"}
          {updatedLabel ? ` · Updated ${updatedLabel}` : null}
        </span>
        <span className={cn(neuCardClass, "px-2 py-1 text-[11px]")}>
          Tenants with billing:{" "}
          <strong className="text-theme-text">
            {overview.totalTenantsWithBilling}
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {BILLING_OVERVIEW_STAT_META.map((stat) => {
          const amount = overviewValue(overview, stat.key);
          return (
            <button
              key={stat.key}
              type="button"
              onClick={() => handleStatClick(stat.target, stat.filter)}
              className="text-left transition-opacity hover:opacity-90"
            >
              <SummaryStat
                label={stat.label}
                amount={amount}
                tone={stat.tone}
                prefix=""
                decimals={0}
                layout="stacked"
              />
            </button>
          );
        })}
      </div>

      {overview.pendingPayments === 0 &&
      overview.processingPayments === 0 &&
      overview.paymentSubscriptionMismatches === 0 &&
      overview.reconciliationJobsPendingOrFailed === 0 ? (
        <EmptyState
          title="No critical billing issues"
          description="Pending payments, mismatches and failed reconciliation jobs are currently clear."
        />
      ) : null}
    </div>
  );
};
