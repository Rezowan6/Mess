import type { NormalizedJobStatus } from "./systemMonitoring.interface.js";

export const isLeaseStuck = (
  status: string,
  leaseExpiresAt: Date | null,
  now = Date.now(),
) =>
  status === "processing" &&
  leaseExpiresAt !== null &&
  leaseExpiresAt.getTime() < now;

export const toPaginationMeta = (
  page: number,
  limit: number,
  total: number,
) => ({
  page,
  limit,
  total,
  totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
});

export const normalizeSourceStatus = (status: string): NormalizedJobStatus => {
  if (status === "queued" || status === "pending") return "pending";
  if (status === "locked" || status === "processing") return "processing";
  if (
    status === "completed" ||
    status === "failed" ||
    status === "retrying" ||
    status === "cancelled"
  )
    return status;
  return "pending";
};

export const monitoringAlertKey = (kind: string, source: string) =>
  `${kind}:${source}`;
