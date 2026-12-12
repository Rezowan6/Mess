import { ApiError } from "@/utils/ApiError.js";
import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import { auditLogService } from "@/modules/auditLog/auditLog.service.js";
import { NotificationOutbox } from "@/modules/notification/notificationOutbox.model.js";
import { NotificationOutboxAudience } from "@/modules/notification/notificationOutbox.constants.js";
import { MealRequestNotificationOutbox } from "@/modules/mealRequestNotification/mealRequestNotificationOutbox.model.js";
import { Notification } from "@/modules/notification/notification.model.js";
import { notificationMonitoringRepository } from "./notificationMonitoring.repository.js";
import {
  aggregateStatus,
  diagnoseError,
  evaluateRetryEligibility,
  mergeAndPage,
  normalizeStage,
} from "./notificationMonitoring.logic.js";
import {
  NotificationMonitoringSource as Source,
  type NotificationMonitoringQuery,
  type NotificationMonitoringRecord,
  type NotificationMonitoringSourceIdentifier,
  type NotificationMonitoringStage,
} from "./notificationMonitoring.interface.js";
import type { NotificationMonitoringRetryBatch } from "./notificationMonitoring.validation.js";

const mapGeneral = (row: any): NotificationMonitoringRecord => {
  const stages = {
    fanout: normalizeStage(
      row.fanoutStatus,
      row.fanoutAttempts,
      row.fanoutLastError,
      row.fanoutAvailableAt,
      row.fanoutLeaseExpiresAt,
      row.fanoutCompletedAt,
    ),
    persistence: normalizeStage(
      row.persistenceStatus,
      row.persistenceAttempts,
      row.persistenceLastError,
      row.persistenceAvailableAt,
      row.persistenceLeaseExpiresAt,
      row.persistenceCompletedAt,
    ),
    realtime: normalizeStage(
      row.realtimeStatus,
      row.realtimeAttempts,
      row.realtimeLastError,
      row.realtimeAvailableAt,
      row.realtimeLeaseExpiresAt,
      row.realtimeCompletedAt,
    ),
    push: normalizeStage(
      row.pushStatus,
      row.pushAttempts,
      row.pushLastError,
      row.pushAvailableAt,
      row.pushLeaseExpiresAt,
      row.pushCompletedAt,
    ),
  };
  return {
    source: Source.GENERAL,
    sourceEventId: String(row.id),
    eventKey: row.eventKey,
    tenantId: row.tenantId,
    userId: row.userId,
    notificationId: row.notificationId,
    notificationType: row.notificationType,
    title: row.title,
    message: row.message,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    aggregateStatus: aggregateStatus(Source.GENERAL, stages),
    stages,
    audience: row.audience,
    parentEventId: row.parentEventId,
    mealSessionId: row.mealSessionId,
  };
};
const mapMeal = (row: any): NotificationMonitoringRecord => {
  const stages = {
    persistence: normalizeStage(
      row.status,
      row.attempts,
      row.lastError,
      row.availableAt,
      row.leaseExpiresAt,
      row.completedAt,
    ),
    realtime: normalizeStage(
      row.realtimeStatus,
      row.realtimeAttempts,
      row.realtimeLastError,
      row.realtimeAvailableAt,
      row.realtimeLeaseExpiresAt,
      row.realtimeCompletedAt,
    ),
    push: normalizeStage(
      row.pushStatus,
      row.pushAttempts,
      row.pushLastError,
      row.pushAvailableAt,
      row.pushLeaseExpiresAt,
      row.pushCompletedAt,
    ),
  };
  return {
    source: Source.MEAL,
    sourceEventId: String(row.id),
    eventKey: row.eventKey,
    tenantId: row.tenantId,
    userId: row.userId,
    notificationId: row.notificationId,
    notificationType: row.notificationType,
    title: row.title,
    message: row.message,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    aggregateStatus: aggregateStatus(Source.MEAL, stages),
    stages,
    mealRequestId: row.mealRequestId,
    mealSessionId: row.mealSessionId,
    eventType: row.eventType,
  };
};
const matches = (
  row: NotificationMonitoringRecord,
  query: NotificationMonitoringQuery,
) =>
  (!query.aggregateStatus || row.aggregateStatus === query.aggregateStatus) &&
  (!query.stage ||
    row.stages[query.stage]?.status === query.stageStatus ||
    (!query.stageStatus && query.stage in row.stages));

class NotificationMonitoringService {
  async getOverview(_actorId: number, query: NotificationMonitoringQuery) {
    const [general, meal] = await Promise.all([
      query.source === Source.MEAL
        ? null
        : notificationMonitoringRepository.countGeneral(query),
      query.source === Source.GENERAL
        ? null
        : notificationMonitoringRepository.countMeal(query),
    ]);
    const g = general ?? {
      sourceEvents: 0,
      persistedNotifications: 0,
      statuses: {},
      realtime: {},
      push: {},
      fanout: {},
      stuck: 0,
    };
    const m = meal ?? {
      sourceEvents: 0,
      persistedNotifications: 0,
      statuses: {},
      realtime: {},
      push: {},
      fanout: {},
      stuck: 0,
    };
    return {
      countingUnits: {
        sourceEvents: "outbox rows",
        persistedNotifications: "distinct notificationId values",
      },
      totals: {
        sourceEvents: g.sourceEvents + m.sourceEvents,
        persistedNotifications:
          g.persistedNotifications + m.persistedNotifications,
        stuck: g.stuck + m.stuck,
      },
      bySource: { general: g, meal: m },
    };
  }
  async getNotifications(_actorId: number, query: NotificationMonitoringQuery) {
    const fetchLimit = Math.min(1000, query.page * query.limit);
    const [general, meal] = await Promise.all([
      query.source === Source.MEAL
        ? []
        : notificationMonitoringRepository.findGeneralCandidates(
            query,
            fetchLimit,
          ),
      query.source === Source.GENERAL
        ? []
        : notificationMonitoringRepository.findMealCandidates(
            query,
            fetchLimit,
          ),
    ]);
    const records = [...general.map(mapGeneral), ...meal.map(mapMeal)].filter(
      (row) => matches(row, query),
    );
    const page = mergeAndPage(
      records,
      query.page,
      query.limit,
      query.sortOrder,
    );
    const [gc, mc] = await Promise.all([
      query.source === Source.MEAL
        ? null
        : notificationMonitoringRepository.countGeneral(query),
      query.source === Source.GENERAL
        ? null
        : notificationMonitoringRepository.countMeal(query),
    ]);
    return {
      rows: page.rows,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: (gc?.sourceEvents ?? 0) + (mc?.sourceEvents ?? 0),
        totalPages: Math.ceil(
          ((gc?.sourceEvents ?? 0) + (mc?.sourceEvents ?? 0)) / query.limit,
        ),
      },
    };
  }
  async getNotification(
    _actorId: number,
    identifier: NotificationMonitoringSourceIdentifier,
  ) {
    const row =
      identifier.source === Source.GENERAL
        ? await notificationMonitoringRepository.findGeneral(identifier)
        : await notificationMonitoringRepository.findMeal(identifier);
    if (!row)
      throw new ApiError(404, "Notification monitoring record not found.");
    const mapped =
      identifier.source === Source.GENERAL ? mapGeneral(row) : mapMeal(row);
    for (const [stage, value] of Object.entries(mapped.stages)) {
      const state = value as any;
      state.retryEligibility = {
        ...evaluateRetryEligibility({
          source: mapped.source,
          stage: stage as NotificationMonitoringStage,
          status: state.rawStatus ?? state.status,
          attempts: state.attempts,
          maxAttempts: env.MEAL_NOTIFICATION_MAX_ATTEMPTS,
          leaseExpiresAt: state.leaseExpiresAt,
          notificationId: mapped.notificationId,
          persistenceCompleted:
            mapped.stages.persistence?.status === "completed",
        }),
        ...diagnoseError(state.lastError),
      };
    }
    return mapped;
  }
  async getTenantSummary(
    actorId: number,
    tenantId: number,
    query: NotificationMonitoringQuery,
  ) {
    return this.getNotifications(actorId, { ...query, tenantId });
  }
  async getTenantSummaries(
    _actorId: number,
    query: NotificationMonitoringQuery,
  ) {
    const rows =
      await notificationMonitoringRepository.findTenantSummaries(query);
    const start = (query.page - 1) * query.limit;
    const total = rows.length;
    return {
      rows: rows.slice(start, start + query.limit),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
  async getMemberHistory(
    actorId: number,
    userId: number,
    query: NotificationMonitoringQuery,
  ) {
    return this.getNotifications(actorId, { ...query, userId });
  }

  async retryBatch(
    actorId: number,
    items: NotificationMonitoringRetryBatch["items"],
    metadata: {
      requestId: string | null;
      ipAddress: string | null;
      userAgent: string | null;
    },
  ) {
    const results = [];
    for (const item of items) {
      try {
        const result = await this.retryStage(
          actorId,
          { source: item.source, sourceEventId: item.sourceEventId },
          item.stage,
          metadata,
        );
        results.push({
          ...item,
          result: "accepted",
          reason: null,
          auditReference: result.auditReference,
          status: result.status,
        });
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : "Retry could not be processed.";
        const reason =
          message.match(/Retry rejected: ([a-z_]+)\./)?.[1] ??
          (error instanceof ApiError && error.statusCode === 404
            ? "source_record_not_found"
            : "retry_failed");
        results.push({
          ...item,
          result: reason === "already_queued" ? "alreadyQueued" : "rejected",
          reason,
        });
      }
    }
    return {
      accepted: results.filter((item) => item.result === "accepted").length,
      rejected: results.filter((item) => item.result === "rejected").length,
      alreadyQueued: results.filter((item) => item.result === "alreadyQueued")
        .length,
      items: results,
      requestMetadata: { requestId: metadata.requestId },
    };
  }
  async retryStage(
    actorId: number,
    identifier: NotificationMonitoringSourceIdentifier,
    stage: NotificationMonitoringStage,
    metadata: {
      requestId: string | null;
      ipAddress: string | null;
      userAgent: string | null;
    },
  ) {
    return sequelize.transaction(async (transaction) => {
      const Model: any =
        identifier.source === Source.GENERAL
          ? NotificationOutbox
          : MealRequestNotificationOutbox;
      const row: any = await Model.findOne({
        where: { id: Number(identifier.sourceEventId) },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!row)
        throw new ApiError(404, "Notification monitoring record not found.");
      const state: any =
        stage === "fanout"
          ? {
              status: row.fanoutStatus,
              attempts: row.fanoutAttempts,
              lease: row.fanoutLeaseExpiresAt,
            }
          : stage === "persistence"
            ? identifier.source === Source.GENERAL
              ? {
                  status: row.persistenceStatus,
                  attempts: row.persistenceAttempts,
                  lease: row.persistenceLeaseExpiresAt,
                }
              : {
                  status: row.status,
                  attempts: row.attempts,
                  lease: row.leaseExpiresAt,
                }
            : stage === "realtime"
              ? {
                  status: row.realtimeStatus,
                  attempts: row.realtimeAttempts,
                  lease: row.realtimeLeaseExpiresAt,
                }
              : {
                  status: row.pushStatus,
                  attempts: row.pushAttempts,
                  lease: row.pushLeaseExpiresAt,
                };
      const persistedNotification =
        stage === "persistence"
          ? await Notification.findOne({
              where: { sourceEventKey: row.eventKey },
              attributes: ["id"],
              paranoid: false,
              transaction,
              lock: transaction.LOCK.UPDATE,
            })
          : null;
      const eligible = evaluateRetryEligibility({
        source: identifier.source,
        stage,
        status: state.status,
        attempts: state.attempts,
        maxAttempts: env.MEAL_NOTIFICATION_MAX_ATTEMPTS,
        leaseExpiresAt: state.lease,
        notificationId: row.notificationId,
        persistenceCompleted:
          identifier.source === Source.GENERAL
            ? row.persistenceStatus === "completed"
            : row.status === "completed",
      });
      const before = {
        source: identifier.source,
        sourceEventId: identifier.sourceEventId,
        stage,
        status: state.status,
        attempts: state.attempts,
      };
      const rejected =
        !eligible.eligible ||
        (stage === "persistence" &&
          (row.notificationId != null || persistedNotification != null)) ||
        (identifier.source === Source.GENERAL &&
          stage === "fanout" &&
          row.audience !== NotificationOutboxAudience.ACTIVE_TENANT_MEMBERS);
      if (rejected) {
        const reason =
          persistedNotification != null || row.notificationId != null
            ? "notification_already_exists"
            : eligible.eligible
              ? "not_applicable"
              : eligible.reason;
        await auditLogService.createAuditLog(
          {
            tenantId: row.tenantId,
            actorId,
            action: "NOTIFICATION_RETRY_REQUESTED",
            entityType: "NOTIFICATION_OUTBOX",
            entityId: identifier.sourceEventId,
            oldValues: before,
            newValues: { ...before, result: "rejected", reason },
            ...metadata,
          },
          transaction,
        );
        throw new ApiError(409, `Retry rejected: ${reason}.`);
      }
      const fields =
        identifier.source === Source.GENERAL
          ? {
              status: `${stage}Status`,
              availableAt: `${stage}AvailableAt`,
              lockedBy: `${stage}LockedBy`,
              lockedAt: `${stage}LockedAt`,
              leaseExpiresAt: `${stage}LeaseExpiresAt`,
              lastError: `${stage}LastError`,
              completedAt: `${stage}CompletedAt`,
            }
          : stage === "persistence"
            ? {
                status: "status",
                availableAt: "availableAt",
                lockedBy: "lockedBy",
                lockedAt: "lockedAt",
                leaseExpiresAt: "leaseExpiresAt",
                lastError: "lastError",
                completedAt: "completedAt",
              }
            : {
                status: `${stage}Status`,
                availableAt: `${stage}AvailableAt`,
                lockedBy: `${stage}LockedBy`,
                lockedAt: `${stage}LockedAt`,
                leaseExpiresAt: `${stage}LeaseExpiresAt`,
                lastError: `${stage}LastError`,
                completedAt: `${stage}CompletedAt`,
              };
      await row.update(
        {
          [fields.status]: "pending",
          [fields.availableAt]: new Date(),
          [fields.lockedBy]: null,
          [fields.lockedAt]: null,
          [fields.leaseExpiresAt]: null,
          [fields.lastError]: null,
          [fields.completedAt]: null,
        },
        { transaction },
      );
      const audit = await auditLogService.createAuditLog(
        {
          tenantId: row.tenantId,
          actorId,
          action: "NOTIFICATION_RETRY_REQUESTED",
          entityType: "NOTIFICATION_OUTBOX",
          entityId: identifier.sourceEventId,
          oldValues: before,
          newValues: { ...before, status: "pending", result: "accepted" },
          ...metadata,
        },
        transaction,
      );
      return {
        accepted: true,
        source: identifier.source,
        sourceEventId: identifier.sourceEventId,
        stage,
        status: "pending",
        attempts: state.attempts,
        auditReference: String(audit.id),
      };
    });
  }
}
export const notificationMonitoringService =
  new NotificationMonitoringService();
