import { QueryTypes } from "sequelize";
import sequelize from "@/configs/db.js";
import type { JobMonitorAdapter } from "../jobMonitor.interface.js";

const stagePending = `(fanout_status = 'pending' OR persistence_status = 'pending' OR realtime_status = 'pending' OR push_status = 'pending')`;
const stageProcessing = `(fanout_status = 'processing' OR persistence_status = 'processing' OR realtime_status = 'processing' OR push_status = 'processing')`;
const stageFailed = `(fanout_status = 'failed' OR persistence_status = 'failed' OR realtime_status = 'failed' OR push_status = 'failed')`;

export const notificationOutboxAdapter: JobMonitorAdapter = {
  source: "notification-outbox",
  async summary() {
    const [row] = await sequelize.query<{
      pending: number;
      processing: number;
      failed: number;
      expiredLease: number;
    }>(
      `SELECT SUM(${stagePending}) AS pending, SUM(${stageProcessing}) AS processing, SUM(${stageFailed}) AS failed,
              SUM(
                (fanout_status = 'processing' AND fanout_lease_expires_at < NOW(3))
                OR (persistence_status = 'processing' AND persistence_lease_expires_at < NOW(3))
                OR (realtime_status = 'processing' AND realtime_lease_expires_at < NOW(3))
                OR (push_status = 'processing' AND push_lease_expires_at < NOW(3))
              ) AS expiredLease
       FROM notification_outbox`,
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
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId,
              COALESCE(fanout_last_error, persistence_last_error, realtime_last_error, push_last_error) AS lastError
       FROM notification_outbox
       WHERE (:tenantId IS NULL OR tenant_id = :tenantId)
       ORDER BY id DESC LIMIT :limit OFFSET :offset`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          tenantId: query.tenantId ?? null,
          limit: query.limit,
          offset: (query.page - 1) * query.limit,
        },
      },
    );
    return {
      total: rows.length,
      rows: rows.map((row) => ({
        source: "notification-outbox" as const,
        jobId: String(row.jobId),
        tenantId: row.tenantId,
        status: "pending" as const,
        attempts: 0,
        startedAt: null,
        completedAt: null,
        lastHeartbeatAt: null,
        leaseExpiresAt: null,
        lastError: row.lastError,
      })),
    };
  },
  async detail(jobId) {
    const [row] = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      fanoutStatus: string;
      persistenceStatus: string;
      realtimeStatus: string;
      pushStatus: string;
      lastError: string | null;
    }>(
      `SELECT id AS jobId, CAST(tenant_id AS CHAR) AS tenantId,
              fanout_status AS fanoutStatus, persistence_status AS persistenceStatus,
              realtime_status AS realtimeStatus, push_status AS pushStatus,
              COALESCE(fanout_last_error, persistence_last_error, realtime_last_error, push_last_error) AS lastError
       FROM notification_outbox WHERE id = :jobId LIMIT 1`,
      { type: QueryTypes.SELECT, replacements: { jobId } },
    );
    if (!row) return null;
    const stages = [
      row.fanoutStatus,
      row.persistenceStatus,
      row.realtimeStatus,
      row.pushStatus,
    ];
    const status = stages.includes("failed")
      ? "failed"
      : stages.includes("processing")
        ? "processing"
        : stages.every((value) => value === "completed" || value === "skipped")
          ? "completed"
          : "pending";
    return {
      source: "notification-outbox" as const,
      jobId: String(row.jobId),
      tenantId: row.tenantId,
      status,
      attempts: 0,
      startedAt: null,
      completedAt: null,
      lastHeartbeatAt: null,
      leaseExpiresAt: null,
      lastError: row.lastError,
      itemFailedCount: null,
    };
  },
};
