import { QueryTypes } from "sequelize";
import sequelize from "@/configs/db.js";
import type { JobMonitorAdapter } from "../jobs/jobMonitor.interface.js";

export const currentBillBulkOutboxAdapter: JobMonitorAdapter = {
  source: "current-bill-bulk-outbox",
  async summary() {
    const [row] = await sequelize.query<{
      pending: number;
      processing: number;
      failed: number;
    }>(
      `SELECT SUM(status = 'pending') AS pending, SUM(status = 'processing') AS processing, SUM(status = 'failed') AS failed
       FROM current_bill_bulk_outbox`,
      { type: QueryTypes.SELECT },
    );
    return {
      pending: Number(row?.pending ?? 0),
      processing: Number(row?.processing ?? 0),
      failed: Number(row?.failed ?? 0),
      expiredLease: 0,
    };
  },
  async list(query) {
    const rows = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      status: "pending" | "processing" | "completed" | "failed";
      attempts: number;
      completedAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId, status, attempts, completed_at AS completedAt, last_error AS lastError
       FROM current_bill_bulk_outbox
       WHERE (:tenantId IS NULL OR tenant_id = :tenantId)
       ORDER BY id DESC LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: { tenantId: query.tenantId ?? null, limit: query.limit },
      },
    );
    return {
      total: rows.length,
      rows: rows.map((row) => ({
        ...row,
        source: "current-bill-bulk-outbox" as const,
        jobId: String(row.jobId),
        startedAt: null,
        lastHeartbeatAt: null,
        leaseExpiresAt: null,
      })),
    };
  },
  async detail(jobId) {
    const listed = await this.list({ page: 1, limit: 1, tenantId: undefined });
    const [row] = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      status: "pending" | "processing" | "completed" | "failed";
      attempts: number;
      completedAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId, status, attempts, completed_at AS completedAt, last_error AS lastError
       FROM current_bill_bulk_outbox WHERE id = :jobId LIMIT 1`,
      { type: QueryTypes.SELECT, replacements: { jobId } },
    );
    void listed;
    if (!row) return null;
    return {
      source: "current-bill-bulk-outbox",
      jobId: String(row.jobId),
      tenantId: row.tenantId,
      status: row.status,
      attempts: Number(row.attempts ?? 0),
      startedAt: null,
      completedAt: row.completedAt,
      lastHeartbeatAt: null,
      leaseExpiresAt: null,
      lastError: row.lastError,
      itemFailedCount: null,
    };
  },
};
