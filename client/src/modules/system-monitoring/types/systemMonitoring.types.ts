import type { ApiResponse } from "@/shared/types/api.types";

export const MONITORING_WORKER_TYPES = [
  "batch",
  "outbox",
  "scheduler",
  "cleanup",
  "reconciliation",
] as const;

export const MONITORING_PROCESS_ROLES = ["all", "api", "worker"] as const;

export const MONITORING_WORKER_STATUSES = [
  "starting",
  "online",
  "stopping",
  "stopped",
] as const;

export const MONITORING_WORKER_PRESENCES = [
  "online",
  "stale",
  "offline",
] as const;

export const MONITORING_LAST_RUN_STATUSES = ["success", "failure"] as const;

export const MONITORING_JOB_SOURCES = [
  "meal-request-generation",
  "meal-request-approval",
  "current-bill-bulk",
  "meal-notification-outbox",
  "notification-outbox",
  "current-bill-bulk-outbox",
] as const;

export const MONITORING_JOB_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
  "retrying",
  "cancelled",
  "stuck",
] as const;

export const MONITORING_ALERT_TYPES = [
  "worker_offline",
  "worker_heartbeat_stale",
  "stuck_job",
  "queue_backlog_high",
  "repeated_job_failure",
  "payment_pending_stuck",
  "payment_processing_stuck",
  "gateway_verification_failed",
  "gateway_callback_processing_failed",
  "payment_subscription_mismatch",
  "subscription_activation_failed",
  "subscription_expiry_not_processed",
  "module_entitlement_mismatch",
  "payment_transaction_mismatch",
] as const;

export const MONITORING_ALERT_STATES = [
  "open",
  "acknowledged",
  "resolved",
] as const;

export type MonitoringWorkerType = (typeof MONITORING_WORKER_TYPES)[number];
export type MonitoringProcessRole = (typeof MONITORING_PROCESS_ROLES)[number];
export type MonitoringWorkerStatus =
  (typeof MONITORING_WORKER_STATUSES)[number];
export type MonitoringWorkerPresence =
  (typeof MONITORING_WORKER_PRESENCES)[number];
export type MonitoringLastRunStatus =
  (typeof MONITORING_LAST_RUN_STATUSES)[number];
export type MonitoringJobSource = (typeof MONITORING_JOB_SOURCES)[number];
export type MonitoringJobStatus = (typeof MONITORING_JOB_STATUSES)[number];
export type MonitoringAlertType = (typeof MONITORING_ALERT_TYPES)[number];
export type MonitoringAlertState = (typeof MONITORING_ALERT_STATES)[number];

export interface IMonitoringWorkerCounts {
  total: number;
  online: number;
  stale: number;
  offline: number;
}

export interface IMonitoringJobSourceSummary {
  source: MonitoringJobSource;
  pending: number;
  processing: number;
  failed: number;
  expiredLease: number;
}

export interface IMonitoringOverviewAlert {
  id: string;
  alertType: MonitoringAlertType;
  source: string | null;
  workerName: string | null;
  state: MonitoringAlertState;
  message: string;
  openedAt: string;
}

export interface IMonitoringOverview {
  workers: IMonitoringWorkerCounts;
  sources: IMonitoringJobSourceSummary[];
  alerts: IMonitoringOverviewAlert[];
}

export interface IMonitoringWorker {
  id: string;
  instanceId: string;
  workerName: string;
  workerType: MonitoringWorkerType;
  processRole: MonitoringProcessRole;
  status: MonitoringWorkerStatus;
  presence: MonitoringWorkerPresence;
  lastHeartbeatAt: string;
  lastRunStartedAt: string | null;
  lastRunFinishedAt: string | null;
  lastRunStatus: MonitoringLastRunStatus | null;
  lastError: string | null;
}

export interface IMonitoringJob {
  source: MonitoringJobSource;
  jobId: string;
  tenantId: string | null;
  status: MonitoringJobStatus;
  attempts: number;
  startedAt: string | null;
  completedAt: string | null;
  lastHeartbeatAt: string | null;
  leaseExpiresAt: string | null;
  lastError: string | null;
  isStuck: boolean;
}

export interface IMonitoringJobDetail extends IMonitoringJob {
  itemFailedCount: number | null;
}

export interface IMonitoringAlert {
  id: string;
  alertType: MonitoringAlertType;
  source: string | null;
  workerName: string | null;
  state: MonitoringAlertState;
  message: string;
  openedAt: string;
  lastSeenAt: string;
}

export interface IMonitoringAlertAcknowledge {
  id: string;
  state: MonitoringAlertState;
}

export interface IMonitoringJobListParams {
  page?: number;
  limit?: number;
  source?: MonitoringJobSource;
  status?: MonitoringJobStatus;
  tenantId?: string;
}

export interface IMonitoringAlertListParams {
  state?: MonitoringAlertState;
  category?: "billing";
}

export type IMonitoringOverviewResponse = ApiResponse<IMonitoringOverview>;
export type IMonitoringWorkerListResponse = ApiResponse<IMonitoringWorker[]>;
export type IMonitoringJobListResponse = ApiResponse<IMonitoringJob[]>;
export type IMonitoringJobDetailResponse = ApiResponse<IMonitoringJobDetail>;
export type IMonitoringAlertListResponse = ApiResponse<IMonitoringAlert[]>;
export type IMonitoringAlertAcknowledgeResponse =
  ApiResponse<IMonitoringAlertAcknowledge>;
