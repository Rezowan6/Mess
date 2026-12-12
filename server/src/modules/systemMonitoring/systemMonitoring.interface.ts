export const WORKER_TYPES = [
  "batch",
  "outbox",
  "scheduler",
  "cleanup",
  "reconciliation",
] as const;
export type WorkerType = (typeof WORKER_TYPES)[number];

export const PROCESS_ROLES = ["all", "api", "worker"] as const;
export type ProcessRole = (typeof PROCESS_ROLES)[number];

export const WORKER_STATUSES = [
  "starting",
  "online",
  "stopping",
  "stopped",
] as const;
export type WorkerStatus = (typeof WORKER_STATUSES)[number];

export const LAST_RUN_STATUSES = ["success", "failure"] as const;
export type LastRunStatus = (typeof LAST_RUN_STATUSES)[number];

export const NORMALIZED_JOB_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
  "retrying",
  "cancelled",
  "stuck",
] as const;
export type NormalizedJobStatus = (typeof NORMALIZED_JOB_STATUSES)[number];

export const JOB_SOURCES = [
  "meal-request-generation",
  "meal-request-approval",
  "current-bill-bulk",
  "meal-notification-outbox",
  "notification-outbox",
  "current-bill-bulk-outbox",
] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

export const LAST_ERROR_MAX_LENGTH = 500;

export const WORKER_METADATA_KEYS = [
  "cycleCount",
  "lastBatchSize",
  "schedule",
] as const;

export type WorkerMetadata = Partial<{
  cycleCount: number;
  lastBatchSize: number;
  schedule: string;
}>;

export interface NormalizedJobSummary {
  source: JobSource;
  jobId: string;
  tenantId: string | null;
  status: NormalizedJobStatus;
  attempts: number;
  startedAt: string | null;
  completedAt: string | null;
  lastHeartbeatAt: string | null;
  leaseExpiresAt: string | null;
  workerName: string | null;
  lastError: string | null;
  isStuck: boolean;
}
