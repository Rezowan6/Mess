import { QueryTypes } from "sequelize";
import sequelize from "@/configs/db.js";
import type { JobMonitorAdapter } from "../jobMonitor.interface.js";

const mapStatus = `CASE
  WHEN status IN ('queued','pending') THEN 'pending'
  WHEN status IN ('processing','locked') THEN 'processing'
  WHEN status = 'completed' THEN 'completed'
  WHEN status = 'failed' THEN 'failed'
  ELSE 'pending' END`;

export const mealRequestGenerationAdapter: JobMonitorAdapter = {
  source: "meal-request-generation",
  async summary() {
    const [row] = await sequelize.query<{
      pending: number;
      processing: number;
      failed: number;
      expiredLease: number;
    }>(
      `SELECT
         SUM(${mapStatus} = 'pending') AS pending,
         SUM(${mapStatus} = 'processing') AS processing,
         SUM(${mapStatus} = 'failed') AS failed,
         SUM(status IN ('processing','locked') AND lease_expires_at < NOW(3)) AS expiredLease
       FROM meal_request_generation_jobs`,
      { type: QueryTypes.SELECT },
    );
    return {
      pending: Number(row?.pending ?? 0),
      processing: Number(row?.processing ?? 0),
      failed: Number(row?.failed ?? 0),
      expiredLease: Number(row?.expiredLease ?? 0),
    };
  },
  async list(query) {
    const rows = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      status: "pending" | "processing" | "completed" | "failed";
      attempts: number;
      startedAt: Date | null;
      completedAt: Date | null;
      lastHeartbeatAt: Date | null;
      leaseExpiresAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId, ${mapStatus} AS status,
              attempts, NULL AS startedAt, completed_at AS completedAt,
              last_heartbeat_at AS lastHeartbeatAt, lease_expires_at AS leaseExpiresAt, last_error AS lastError
       FROM meal_request_generation_jobs
       WHERE (:tenantId IS NULL OR tenant_id = :tenantId)
       ORDER BY id DESC
       LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: { tenantId: query.tenantId ?? null, limit: query.limit },
      },
    );
    return {
      total: rows.length,
      rows: rows.map((row) => ({
        ...row,
        source: "meal-request-generation" as const,
        jobId: String(row.jobId),
      })),
    };
  },
  async detail(jobId) {
    const [row] = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      status: "pending" | "processing" | "completed" | "failed";
      attempts: number;
      completedAt: Date | null;
      lastHeartbeatAt: Date | null;
      leaseExpiresAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId, ${mapStatus} AS status,
              attempts, completed_at AS completedAt, last_heartbeat_at AS lastHeartbeatAt,
              lease_expires_at AS leaseExpiresAt, last_error AS lastError
       FROM meal_request_generation_jobs WHERE id = :jobId LIMIT 1`,
      { type: QueryTypes.SELECT, replacements: { jobId } },
    );
    if (!row) return null;
    return {
      source: "meal-request-generation",
      jobId: String(row.jobId),
      tenantId: row.tenantId,
      status: row.status,
      attempts: Number(row.attempts ?? 0),
      startedAt: null,
      completedAt: row.completedAt,
      lastHeartbeatAt: row.lastHeartbeatAt,
      leaseExpiresAt: row.leaseExpiresAt,
      lastError: row.lastError,
      itemFailedCount: null,
    };
  },
};
