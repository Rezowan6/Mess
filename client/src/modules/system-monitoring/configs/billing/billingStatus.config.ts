import type { IBadgeVariant } from "@/shared/components/ui/Badge";
import type { SummaryStatTone } from "@/shared/components/ui/SummaryStat";
import type { TimelineTone } from "@/shared/components/ui/Timeline";

export const BILLING_PAYMENT_STATUS_BADGE: Record<
  string,
  { label: string; variant: IBadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  PROCESSING: { label: "Processing", variant: "accent" },
  SUCCESS: { label: "Success", variant: "success" },
  FAILED: { label: "Failed", variant: "error" },
  CANCELLED: { label: "Cancelled", variant: "neutral" },
  REFUNDED: { label: "Refunded", variant: "info" },
};

export const BILLING_SUBSCRIPTION_STATUS_BADGE: Record<
  string,
  { label: string; variant: IBadgeVariant }
> = {
  FREE: { label: "Free", variant: "info" },
  ACTIVE: { label: "Active", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
  EXPIRED: { label: "Expired", variant: "error" },
  CANCELLED: { label: "Cancelled", variant: "neutral" },
};

export const BILLING_JOB_STATUS_BADGE: Record<
  string,
  { label: string; variant: IBadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  PROCESSING: { label: "Processing", variant: "accent" },
  COMPLETED: { label: "Completed", variant: "success" },
  FAILED: { label: "Failed", variant: "error" },
  CANCELLED: { label: "Cancelled", variant: "neutral" },
};

export const BILLING_INCIDENT_SEVERITY_BADGE: Record<
  string,
  { label: string; variant: IBadgeVariant }
> = {
  LOW: { label: "Low", variant: "info" },
  MEDIUM: { label: "Medium", variant: "warning" },
  HIGH: { label: "High", variant: "error" },
  CRITICAL: { label: "Critical", variant: "error" },
};

export const BILLING_INCIDENT_STATE_BADGE: Record<
  string,
  { label: string; variant: IBadgeVariant }
> = {
  OPEN: { label: "Open", variant: "error" },
  ACKNOWLEDGED: { label: "Acknowledged", variant: "warning" },
  RESOLVED: { label: "Resolved", variant: "success" },
};

export const BILLING_GATEWAY_LABEL: Record<string, string> = {
  BKASH: "bKash",
  NAGAD: "Nagad",
  ROCKET: "Rocket",
  STRIPE: "Stripe",
  FAKE: "Fake",
};

export const BILLING_CHANGE_TYPE_LABEL: Record<string, string> = {
  INITIAL: "Initial",
  RENEWAL: "Renewal",
  UPGRADE: "Upgrade",
  DOWNGRADE: "Downgrade",
};

export const BILLING_OVERVIEW_STAT_META: {
  key: string;
  label: string;
  tone: SummaryStatTone;
  filter?: { status?: string; needsAttention?: boolean };
  target: "payments" | "subscriptions" | "jobs" | "incidents";
}[] = [
  {
    key: "pendingPayments",
    label: "Pending payments",
    tone: "warning",
    filter: { status: "PENDING" },
    target: "payments",
  },
  {
    key: "processingPayments",
    label: "Processing payments",
    tone: "accent",
    filter: { status: "PROCESSING" },
    target: "payments",
  },
  {
    key: "successPayments",
    label: "Success payments",
    tone: "success",
    filter: { status: "SUCCESS" },
    target: "payments",
  },
  {
    key: "failedPayments",
    label: "Failed payments",
    tone: "error",
    filter: { status: "FAILED" },
    target: "payments",
  },
  {
    key: "gatewayVerificationFailures",
    label: "Gateway verify failures",
    tone: "error",
    filter: { needsAttention: true },
    target: "payments",
  },
  {
    key: "failedWebhookEvents",
    label: "Failed webhooks",
    tone: "error",
    target: "jobs",
  },
  {
    key: "paymentSubscriptionMismatches",
    label: "Pay–Sub mismatches",
    tone: "warning",
    filter: { needsAttention: true },
    target: "subscriptions",
  },
  {
    key: "activationPendingOrFailed",
    label: "Activation issues",
    tone: "warning",
    filter: { needsAttention: true },
    target: "subscriptions",
  },
  {
    key: "expiredSubscriptions",
    label: "Expired subscriptions",
    tone: "secondary",
    filter: { status: "EXPIRED" },
    target: "subscriptions",
  },
  {
    key: "moduleEntitlementMismatches",
    label: "Module mismatches",
    tone: "error",
    target: "incidents",
  },
  {
    key: "reconciliationJobsPendingOrFailed",
    label: "Recon jobs issues",
    tone: "warning",
    target: "jobs",
  },
];

export const gatewayEventTimelineTone = (status: string): TimelineTone => {
  const s = status.toUpperCase();
  if (s === "SUCCESS" || s === "COMPLETED" || s === "VERIFIED") return "success";
  if (s === "FAILED" || s === "ERROR") return "danger";
  if (s === "PENDING" || s === "PROCESSING") return "warning";
  return "info";
};

export const resolvePaymentStatusBadge = (status: string) => {
  const key = status.toUpperCase();
  return (
    BILLING_PAYMENT_STATUS_BADGE[key] ?? {
      label: status,
      variant: "neutral" as IBadgeVariant,
    }
  );
};

export const resolveSubscriptionStatusBadge = (status: string) => {
  const key = status.toUpperCase();
  return (
    BILLING_SUBSCRIPTION_STATUS_BADGE[key] ?? {
      label: status,
      variant: "neutral" as IBadgeVariant,
    }
  );
};

export const resolveJobStatusBadge = (status: string) => {
  const key = status.toUpperCase();
  return (
    BILLING_JOB_STATUS_BADGE[key] ?? {
      label: status,
      variant: "neutral" as IBadgeVariant,
    }
  );
};

export const createIdempotencyKey = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
