import { ApiError } from "@/utils/ApiError.js";
import { notificationMonitoringRepository } from "./notificationMonitoring.repository.js";
import {
  aggregateStatus,
  mergeAndPage,
  normalizeStage,
} from "./notificationMonitoring.logic.js";
import {
  NotificationMonitoringSource as Source,
  type NotificationMonitoringQuery,
  type NotificationMonitoringRecord,
  type NotificationMonitoringSourceIdentifier,
} from "./notificationMonitoring.interface.js";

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
    return identifier.source === Source.GENERAL
      ? mapGeneral(row)
      : mapMeal(row);
  }
  async getTenantSummary(actorId: number, tenantId: number) {
    return this.getNotifications(actorId, {
      source: "all",
      tenantId,
      page: 1,
      limit: 20,
      sortOrder: "DESC",
    });
  }
  async getTenantSummaries(
    _actorId: number,
    query: NotificationMonitoringQuery,
  ) {
    return this.getOverview(_actorId, query);
  }
  async getMemberHistory(actorId: number, userId: number) {
    return this.getNotifications(actorId, {
      source: "all",
      userId,
      page: 1,
      limit: 20,
      sortOrder: "DESC",
    });
  }
}
export const notificationMonitoringService =
  new NotificationMonitoringService();
