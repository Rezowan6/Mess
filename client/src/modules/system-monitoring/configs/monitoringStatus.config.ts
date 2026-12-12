import type { IBadgeVariant } from "@/shared/components/ui/Badge/badge.types";
import type { SummaryStatTone } from "@/shared/components/ui/SummaryStat";
import type { TimelineTone } from "@/shared/components/ui/Timeline";

import type {
  MonitoringAlertState,
  MonitoringAlertType,
  MonitoringJobSource,
  MonitoringJobStatus,
  MonitoringLastRunStatus,
  MonitoringWorkerPresence,
  MonitoringWorkerStatus,
} from "../types/systemMonitoring.types";

export const WORKER_PRESENCE_BADGE: Record<
  MonitoringWorkerPresence,
  { label: string; variant: IBadgeVariant }
> = {
  online: { label: "Online", variant: "success" },
  stale: { label: "Stale", variant: "warning" },
  offline: { label: "Offline", variant: "error" },
};

export const WORKER_PRESENCE_INDICATOR: Record<
  MonitoringWorkerPresence,
  { active: boolean; activeClassName: string; inactiveClassName: string }
> = {
  online: {
    active: true,
    activeClassName: "bg-theme-success",
    inactiveClassName: "bg-theme-success",
  },
  stale: {
    active: true,
    activeClassName: "bg-theme-warning",
    inactiveClassName: "bg-theme-warning",
  },
  offline: {
    active: false,
    activeClassName: "bg-theme-danger",
    inactiveClassName: "bg-theme-danger",
  },
};

export const WORKER_STATUS_BADGE: Record<
  MonitoringWorkerStatus,
  { label: string; variant: IBadgeVariant }
> = {
  starting: { label: "Starting", variant: "info" },
  online: { label: "Online", variant: "success" },
  stopping: { label: "Stopping", variant: "warning" },
  stopped: { label: "Stopped", variant: "neutral" },
};

export const LAST_RUN_STATUS_BADGE: Record<
  MonitoringLastRunStatus,
  { label: string; variant: IBadgeVariant }
> = {
  success: { label: "Success", variant: "success" },
  failure: { label: "Failure", variant: "error" },
};

export const JOB_STATUS_BADGE: Record<
  MonitoringJobStatus,
  { label: string; variant: IBadgeVariant }
> = {
  pending: { label: "Pending", variant: "info" },
  processing: { label: "Processing", variant: "accent" },
  completed: { label: "Completed", variant: "success" },
  failed: { label: "Failed", variant: "error" },
  retrying: { label: "Retrying", variant: "warning" },
  cancelled: { label: "Cancelled", variant: "neutral" },
  stuck: { label: "Stuck", variant: "error" },
};

export const JOB_STATUS_TONE: Record<MonitoringJobStatus, SummaryStatTone> = {
  pending: "info",
  processing: "accent",
  completed: "success",
  failed: "error",
  retrying: "warning",
  cancelled: "secondary",
  stuck: "error",
};

export const JOB_SOURCE_LABEL: Record<MonitoringJobSource, string> = {
  "meal-request-generation": "Meal Request Generation",
  "meal-request-approval": "Meal Request Approval",
  "current-bill-bulk": "Current Bill Bulk",
  "meal-notification-outbox": "Meal Notification Outbox",
  "notification-outbox": "General Notification Outbox",
  "current-bill-bulk-outbox": "Current Bill Bulk Outbox",
};

export const ALERT_STATE_BADGE: Record<
  MonitoringAlertState,
  { label: string; variant: IBadgeVariant }
> = {
  open: { label: "Open", variant: "error" },
  acknowledged: { label: "Acknowledged", variant: "warning" },
  resolved: { label: "Resolved", variant: "success" },
};

export const ALERT_TYPE_LABEL: Record<MonitoringAlertType, string> = {
  worker_offline: "Worker Offline",
  worker_heartbeat_stale: "Heartbeat Stale",
  stuck_job: "Stuck Job",
  queue_backlog_high: "Queue Backlog High",
  repeated_job_failure: "Repeated Job Failure",
  payment_pending_stuck: "Payment Pending Stuck",
  payment_processing_stuck: "Payment Processing Stuck",
  gateway_verification_failed: "Gateway Verification Failed",
  gateway_callback_processing_failed: "Gateway Callback Processing Failed",
  payment_subscription_mismatch: "Payment / Subscription Mismatch",
  subscription_activation_failed: "Subscription Activation Failed",
  subscription_expiry_not_processed: "Subscription Expiry Not Processed",
  module_entitlement_mismatch: "Module Entitlement Mismatch",
  payment_transaction_mismatch: "Payment Transaction Mismatch",
};

export const ALERT_TYPE_TIMELINE_TONE: Record<MonitoringAlertType, TimelineTone> =
  {
    worker_offline: "danger",
    worker_heartbeat_stale: "warning",
    stuck_job: "danger",
    queue_backlog_high: "warning",
    repeated_job_failure: "danger",
    payment_pending_stuck: "warning",
    payment_processing_stuck: "warning",
    gateway_verification_failed: "danger",
    gateway_callback_processing_failed: "danger",
    payment_subscription_mismatch: "danger",
    subscription_activation_failed: "danger",
    subscription_expiry_not_processed: "warning",
    module_entitlement_mismatch: "danger",
    payment_transaction_mismatch: "danger",
  };

export const WORKER_COUNT_TONE: Record<
  keyof Pick<
    import("../types/systemMonitoring.types").IMonitoringWorkerCounts,
    "online" | "stale" | "offline" | "total"
  >,
  SummaryStatTone
> = {
  total: "info",
  online: "success",
  stale: "warning",
  offline: "error",
};
