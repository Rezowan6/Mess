import { QueryTypes } from "sequelize";
import sequelize from "@/configs/db.js";
import type { JobMonitorAdapter } from "../jobMonitor.interface.js";

export const mealRequestApprovalAdapter: JobMonitorAdapter = {
  source: "meal-request-approval",
  async summary() {
    const [row] = await sequelize.query<{
      pending: number;
      processing: number;
      failed: number;
      expiredLease: number;
    }>(
      `SELECT
         SUM(status = 'pending') AS pending,
         SUM(status = 'processing') AS processing,
         SUM(status = 'failed') AS failed,
         SUM(status = 'processing' AND lease_expires_at < NOW(3)) AS expiredLease
       FROM meal_request_approval_jobs`,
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
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId, status, retry_count AS attempts,
              started_at AS startedAt, completed_at AS completedAt, last_heartbeat_at AS lastHeartbeatAt,
              lease_expires_at AS leaseExpiresAt, NULL AS lastError
       FROM meal_request_approval_jobs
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
        source: "meal-request-approval" as const,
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
      startedAt: Date | null;
      completedAt: Date | null;
      lastHeartbeatAt: Date | null;
      leaseExpiresAt: Date | null;
      itemFailedCount: number;
    }>(
      `SELECT j.id AS jobId, CAST(j.tenant_id AS CHAR) AS tenantId, j.status, j.retry_count AS attempts,
              j.started_at AS startedAt, j.completed_at AS completedAt, j.last_heartbeat_at AS lastHeartbeatAt,
              j.lease_expires_at AS leaseExpiresAt,
              (SELECT COUNT(*) FROM meal_request_approval_job_items i WHERE i.job_id = j.id AND i.status = 'failed') AS itemFailedCount
       FROM meal_request_approval_jobs j WHERE j.id = :jobId LIMIT 1`,
      { type: QueryTypes.SELECT, replacements: { jobId } },
    );
    if (!row) return null;
    return {
      ...row,
      source: "meal-request-approval",
      jobId: String(row.jobId),
      lastError: null,
      itemFailedCount: Number(row.itemFailedCount),
    };
  },
};
