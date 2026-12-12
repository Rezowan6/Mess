import { CurrentBillJob } from "@/modules/currentBill/currentBillJob.model.js";
import { Op } from "sequelize";
import type { JobMonitorAdapter } from "../jobMonitor.interface.js";

const map = (status: string) =>
  status === "pending" ||
  status === "processing" ||
  status === "completed" ||
  status === "failed"
    ? status
    : "pending";

export const currentBillBulkAdapter: JobMonitorAdapter = {
  source: "current-bill-bulk",
  async summary() {
    const [pending, processing, failed, expiredLease] = await Promise.all([
      CurrentBillJob.count({ where: { jobStatus: "pending" } }),
      CurrentBillJob.count({ where: { jobStatus: "processing" } }),
      CurrentBillJob.count({ where: { jobStatus: "failed" } }),
      CurrentBillJob.count({
        where: {
          jobStatus: "processing",
          leaseExpiresAt: { [Op.lt]: new Date() },
        },
      }),
    ]);
    return { pending, processing, failed, expiredLease };
  },
  async list(query) {
    const where = {
      ...(query.tenantId ? { tenantId: Number(query.tenantId) } : {}),
      ...(query.status &&
      query.status !== "stuck" &&
      query.status !== "retrying" &&
      query.status !== "cancelled"
        ? { jobStatus: query.status }
        : {}),
    };
    const { rows, count } = await CurrentBillJob.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
    return {
      total: count,
      rows: rows.map((row) => ({
        source: "current-bill-bulk" as const,
        jobId: String(row.id),
        tenantId: String(row.tenantId),
        status: map(row.jobStatus),
        attempts: row.attempts ?? 0,
        startedAt: row.startedAt ?? null,
        completedAt: row.completedAt ?? null,
        lastHeartbeatAt: row.lastHeartbeatAt ?? null,
        leaseExpiresAt: row.leaseExpiresAt ?? null,
        lastError: row.lastError,
      })),
    };
  },
  async detail(jobId) {
    const row = await CurrentBillJob.findByPk(jobId);
    if (!row) return null;
    return {
      source: "current-bill-bulk",
      jobId: String(row.id),
      tenantId: String(row.tenantId),
      status: map(row.jobStatus),
      attempts: row.attempts ?? 0,
      startedAt: row.startedAt ?? null,
      completedAt: row.completedAt ?? null,
      lastHeartbeatAt: row.lastHeartbeatAt ?? null,
      leaseExpiresAt: row.leaseExpiresAt ?? null,
      lastError: row.lastError,
      itemFailedCount: null,
    };
  },
};
