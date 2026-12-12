import type { MonitoringJobStatus } from "../types/systemMonitoring.types";

export const MONITORING_POLL_MS = {
  overview: 20_000,
  workers: 12_000,
  jobs: 12_000,
  alerts: 25_000,
  jobDetails: 8_000,
  billingOverview: 25_000,
  billingLists: 20_000,
  billingDetails: 10_000,
} as const;

const QUIET_JOB_STATUSES = new Set<MonitoringJobStatus>([
  "completed",
  "failed",
  "cancelled",
]);

export const isQuietJobStatus = (status?: MonitoringJobStatus) =>
  Boolean(status && QUIET_JOB_STATUSES.has(status));

export const monitoringRefetchInterval = (intervalMs?: number | false) => {
  if (intervalMs === false) return false;

  if (
    typeof document !== "undefined" &&
    document.visibilityState !== "visible"
  ) {
    return false;
  }

  return intervalMs;
};
