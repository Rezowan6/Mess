import type {
  JobSource,
  NormalizedJobStatus,
} from "../systemMonitoring.interface.js";

export interface JobListQuery {
  page: number;
  limit: number;
  source?: JobSource | undefined;
  status?: NormalizedJobStatus | undefined;
  tenantId?: string | undefined;
}

export interface JobMonitorAdapter {
  source: JobSource;
  summary(): Promise<{
    pending: number;
    processing: number;
    failed: number;
    expiredLease: number;
  }>;
  list(query: JobListQuery): Promise<{
    rows: Array<{
      source: JobSource;
      jobId: string;
      tenantId: string | null;
      status: NormalizedJobStatus;
      attempts: number;
      startedAt: Date | null;
      completedAt: Date | null;
      lastHeartbeatAt: Date | null;
      leaseExpiresAt: Date | null;
      lastError: string | null;
    }>;
    total: number;
  }>;
  detail(jobId: string): Promise<{
    source: JobSource;
    jobId: string;
    tenantId: string | null;
    status: NormalizedJobStatus;
    attempts: number;
    startedAt: Date | null;
    completedAt: Date | null;
    lastHeartbeatAt: Date | null;
    leaseExpiresAt: Date | null;
    lastError: string | null;
    itemFailedCount: number | null;
  } | null>;
}
