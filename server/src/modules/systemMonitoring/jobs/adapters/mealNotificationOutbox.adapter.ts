import { QueryTypes } from "sequelize";
import sequelize from "@/configs/db.js";
import type { JobMonitorAdapter } from "../jobMonitor.interface.js";

type MealNotificationJobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

const getNormalizedStatus = (statuses: string[]): MealNotificationJobStatus => {
  if (statuses.includes("failed")) return "failed";
  if (statuses.includes("processing")) return "processing";

  if (
    statuses.every(
      (status) => status === "completed" || status === "notification_created",
    )
  ) {
    return "completed";
  }

  return "pending";
};

export const mealNotificationOutboxAdapter: JobMonitorAdapter = {
  source: "meal-notification-outbox",

  async summary() {
    const [row] = await sequelize.query<{
      pending: number;
      processing: number;
      failed: number;
      expiredLease: number;
    }>(
      `SELECT
        COALESCE(SUM(
          status = 'pending'
          OR realtime_status = 'pending'
          OR push_status = 'pending'
        ), 0) AS pending,

        COALESCE(SUM(
          status = 'processing'
          OR realtime_status = 'processing'
          OR push_status = 'processing'
        ), 0) AS processing,

        COALESCE(SUM(
          status = 'failed'
          OR realtime_status = 'failed'
          OR push_status = 'failed'
        ), 0) AS failed,

        COALESCE(SUM(
          (status = 'processing' AND lease_expires_at < NOW(3))
          OR (realtime_status = 'processing' AND realtime_lease_expires_at < NOW(3))
          OR (push_status = 'processing' AND push_lease_expires_at < NOW(3))
        ), 0) AS expiredLease

      FROM meal_request_notification_outbox`,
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
      status: string;
      attempts: number;
      startedAt: Date | null;
      completedAt: Date | null;
      leaseExpiresAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT
        id AS jobId,
        CAST(tenant_id AS CHAR) AS tenantId,

        CASE
          WHEN status = 'failed'
            OR realtime_status = 'failed'
            OR push_status = 'failed'
            THEN 'failed'

          WHEN status = 'processing'
            OR realtime_status = 'processing'
            OR push_status = 'processing'
            THEN 'processing'

          WHEN status IN ('completed', 'notification_created')
            AND realtime_status = 'completed'
            AND push_status = 'completed'
            THEN 'completed'

          ELSE 'pending'
        END AS status,

        (
          attempts + realtime_attempts + push_attempts
        ) AS attempts,

        COALESCE(locked_at, realtime_locked_at, push_locked_at) AS startedAt,
        completed_at AS completedAt,

        COALESCE(
          lease_expires_at,
          realtime_lease_expires_at,
          push_lease_expires_at
        ) AS leaseExpiresAt,

        COALESCE(
          last_error,
          realtime_last_error,
          push_last_error
        ) AS lastError

      FROM meal_request_notification_outbox
      WHERE (:tenantId IS NULL OR tenant_id = :tenantId)
      ORDER BY id DESC
      LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          tenantId: query.tenantId ?? null,
          limit: query.limit,
        },
      },
    );

    return {
      total: rows.length,
      rows: rows.map((row) => ({
        source: "meal-notification-outbox" as const,
        jobId: String(row.jobId),
        tenantId: row.tenantId,
        status: getNormalizedStatus([row.status]),
        attempts: Number(row.attempts ?? 0),
        startedAt: row.startedAt,
        completedAt: row.completedAt,
        lastHeartbeatAt: null,
        leaseExpiresAt: row.leaseExpiresAt,
        lastError: row.lastError,
      })),
    };
  },

  async detail(jobId) {
    const [row] = await sequelize.query<{
      jobId: string;
      tenantId: string | null;
      persistenceStatus: string;
      realtimeStatus: string;
      pushStatus: string;
      attempts: number;
      startedAt: Date | null;
      completedAt: Date | null;
      leaseExpiresAt: Date | null;
      lastError: string | null;
    }>(
      `SELECT
        id AS jobId,
        CAST(tenant_id AS CHAR) AS tenantId,

        status AS persistenceStatus,
        realtime_status AS realtimeStatus,
        push_status AS pushStatus,

        (
          attempts + realtime_attempts + push_attempts
        ) AS attempts,

        COALESCE(locked_at, realtime_locked_at, push_locked_at) AS startedAt,
        completed_at AS completedAt,

        COALESCE(
          lease_expires_at,
          realtime_lease_expires_at,
          push_lease_expires_at
        ) AS leaseExpiresAt,

        COALESCE(
          last_error,
          realtime_last_error,
          push_last_error
        ) AS lastError

      FROM meal_request_notification_outbox
      WHERE id = :jobId
      LIMIT 1`,
      {
        type: QueryTypes.SELECT,
        replacements: { jobId },
      },
    );

    if (!row) return null;

    const status = getNormalizedStatus([
      row.persistenceStatus,
      row.realtimeStatus,
      row.pushStatus,
    ]);

    return {
      source: "meal-notification-outbox" as const,
      jobId: String(row.jobId),
      tenantId: row.tenantId,
      status,
      attempts: Number(row.attempts ?? 0),
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      lastHeartbeatAt: null,
      leaseExpiresAt: row.leaseExpiresAt,
      lastError: row.lastError,
      itemFailedCount: null,
    };
  },
};
