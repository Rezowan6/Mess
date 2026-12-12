import { Op, fn, literal } from "sequelize";
import { Notification } from "@/modules/notification/notification.model.js";
import { NotificationOutbox } from "@/modules/notification/notificationOutbox.model.js";
import { MealRequestNotificationOutbox } from "@/modules/mealRequestNotification/mealRequestNotificationOutbox.model.js";
import type {
  NotificationMonitoringQuery,
  NotificationMonitoringSource,
  NotificationMonitoringSourceIdentifier,
} from "./notificationMonitoring.interface.js";

const MAX_CANDIDATES = 1_000;
const boundedLimit = (limit: number): number =>
  Math.min(MAX_CANDIDATES, Math.max(1, limit));

type Where = Record<string | symbol, unknown>;

const dateWhere = (query: NotificationMonitoringQuery): Where => ({
  ...(query.startDate || query.endDate
    ? {
        createdAt: {
          ...(query.startDate ? { [Op.gte]: query.startDate } : {}),
          ...(query.endDate ? { [Op.lte]: query.endDate } : {}),
        },
      }
    : {}),
  ...(query.tenantId ? { tenantId: query.tenantId } : {}),
  ...(query.userId ? { userId: query.userId } : {}),
  ...(query.notificationType
    ? { notificationType: query.notificationType }
    : {}),
});

const stageWhere = (
  query: NotificationMonitoringQuery,
  source: NotificationMonitoringSource,
): Where => {
  if (
    !query.stage ||
    !query.stageStatus ||
    (source === "meal" && query.stage === "fanout")
  )
    return {};
  const field =
    source === "general"
      ? (
          {
            fanout: "fanoutStatus",
            persistence: "persistenceStatus",
            realtime: "realtimeStatus",
            push: "pushStatus",
          } as Record<string, string>
        )[query.stage]
      : (
          {
            persistence: "status",
            realtime: "realtimeStatus",
            push: "pushStatus",
          } as Record<string, string>
        )[query.stage];
  return field
    ? {
        [field]:
          query.stageStatus === "unknown" ||
          query.stageStatus === "not_applicable"
            ? "__unsupported__"
            : query.stageStatus,
      }
    : {};
};

export interface MonitoringCounts {
  sourceEvents: number;
  persistedNotifications: number;
  statuses: Record<string, number>;
  realtime: Record<string, number>;
  push: Record<string, number>;
  fanout: Record<string, number>;
  stuck: number;
}

class NotificationMonitoringRepository {
  async findTenantSummaries(query: NotificationMonitoringQuery) {
    const [general, meal] = await Promise.all([
      query.source === "meal"
        ? []
        : NotificationOutbox.findAll({
            attributes: [
              "tenantId",
              [fn("COUNT", literal("id")), "sourceEvents"],
            ],
            where: dateWhere(query),
            group: ["tenantId"],
            order: [["tenantId", "ASC"]],
            raw: true,
          }),
      query.source === "general"
        ? []
        : MealRequestNotificationOutbox.findAll({
            attributes: [
              "tenantId",
              [fn("COUNT", literal("id")), "sourceEvents"],
            ],
            where: dateWhere(query),
            group: ["tenantId"],
            order: [["tenantId", "ASC"]],
            raw: true,
          }),
    ]);
    const grouped = new Map<
      number,
      { tenantId: number; general: number; meal: number }
    >();
    for (const row of general as any[]) {
      const tenantId = Number(row.tenantId);
      grouped.set(tenantId, {
        tenantId,
        general: Number(row.sourceEvents),
        meal: 0,
      });
    }
    for (const row of meal as any[]) {
      const tenantId = Number(row.tenantId);
      const current = grouped.get(tenantId) ?? {
        tenantId,
        general: 0,
        meal: 0,
      };
      current.meal = Number(row.sourceEvents);
      grouped.set(tenantId, current);
    }
    return [...grouped.values()].sort((a, b) => a.tenantId - b.tenantId);
  }

  async findGeneralCandidates(
    query: NotificationMonitoringQuery,
    limit = query.limit * query.page,
  ): Promise<NotificationOutbox[]> {
    return NotificationOutbox.findAll({
      where: { ...dateWhere(query), ...stageWhere(query, "general") },
      order: [
        ["createdAt", query.sortOrder],
        ["id", query.sortOrder],
      ],
      limit: boundedLimit(limit),
    });
  }

  async findMealCandidates(
    query: NotificationMonitoringQuery,
    limit = query.limit * query.page,
  ): Promise<MealRequestNotificationOutbox[]> {
    return MealRequestNotificationOutbox.findAll({
      where: { ...dateWhere(query), ...stageWhere(query, "meal") },
      order: [
        ["createdAt", query.sortOrder],
        ["id", query.sortOrder],
      ],
      limit: boundedLimit(limit),
    });
  }

  async findGeneral(
    identifier: NotificationMonitoringSourceIdentifier,
  ): Promise<NotificationOutbox | null> {
    return NotificationOutbox.findOne({
      where: { id: Number(identifier.sourceEventId) },
    });
  }

  async findMeal(
    identifier: NotificationMonitoringSourceIdentifier,
  ): Promise<MealRequestNotificationOutbox | null> {
    return MealRequestNotificationOutbox.findOne({
      where: { id: Number(identifier.sourceEventId) },
    });
  }

  async countGeneral(
    query: NotificationMonitoringQuery,
  ): Promise<MonitoringCounts> {
    const where = dateWhere(query);
    const [sourceEvents, persistedNotifications, row] = await Promise.all([
      NotificationOutbox.count({ where }),
      Notification.count({
        where: {
          ...where,
          sourceEventKey: {
            [Op.in]: literal(
              "(SELECT event_key FROM notification_outbox WHERE notification_id IS NOT NULL)",
            ),
          },
        },
      }),
      NotificationOutbox.findOne({
        attributes: [
          [
            fn(
              "COUNT",
              literal("CASE WHEN persistence_status = 'completed' THEN 1 END"),
            ),
            "persistenceCompleted",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN realtime_status = 'completed' THEN 1 END"),
            ),
            "realtimeCompleted",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN realtime_status = 'failed' THEN 1 END"),
            ),
            "realtimeFailed",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN push_status = 'completed' THEN 1 END"),
            ),
            "pushCompleted",
          ],
          [
            fn("COUNT", literal("CASE WHEN push_status = 'failed' THEN 1 END")),
            "pushFailed",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN fanout_status = 'pending' THEN 1 END"),
            ),
            "fanoutPending",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN fanout_status = 'failed' THEN 1 END"),
            ),
            "fanoutFailed",
          ],
          [
            fn(
              "COUNT",
              literal(
                "CASE WHEN (persistence_status = 'processing' AND persistence_lease_expires_at < NOW()) OR (realtime_status = 'processing' AND realtime_lease_expires_at < NOW()) OR (push_status = 'processing' AND push_lease_expires_at < NOW()) OR (fanout_status = 'processing' AND fanout_lease_expires_at < NOW()) THEN 1 END",
              ),
            ),
            "stuck",
          ],
        ],
        where,
        raw: true,
      }),
    ]);
    return {
      sourceEvents,
      persistedNotifications,
      statuses: { completed: Number((row as any)?.persistenceCompleted ?? 0) },
      realtime: {
        completed: Number((row as any)?.realtimeCompleted ?? 0),
        failed: Number((row as any)?.realtimeFailed ?? 0),
      },
      push: {
        completed: Number((row as any)?.pushCompleted ?? 0),
        failed: Number((row as any)?.pushFailed ?? 0),
      },
      fanout: {
        pending: Number((row as any)?.fanoutPending ?? 0),
        failed: Number((row as any)?.fanoutFailed ?? 0),
      },
      stuck: Number((row as any)?.stuck ?? 0),
    };
  }

  async countMeal(
    query: NotificationMonitoringQuery,
  ): Promise<MonitoringCounts> {
    const where = dateWhere(query);
    const [sourceEvents, persistedNotifications, row] = await Promise.all([
      MealRequestNotificationOutbox.count({ where }),
      Notification.count({
        where: {
          ...where,
          sourceEventKey: {
            [Op.in]: literal(
              "(SELECT event_key FROM meal_request_notification_outbox WHERE notification_id IS NOT NULL)",
            ),
          },
        },
      }),
      MealRequestNotificationOutbox.findOne({
        attributes: [
          [
            fn("COUNT", literal("CASE WHEN status = 'completed' THEN 1 END")),
            "persistenceCompleted",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN realtime_status = 'completed' THEN 1 END"),
            ),
            "realtimeCompleted",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN realtime_status = 'failed' THEN 1 END"),
            ),
            "realtimeFailed",
          ],
          [
            fn(
              "COUNT",
              literal("CASE WHEN push_status = 'completed' THEN 1 END"),
            ),
            "pushCompleted",
          ],
          [
            fn("COUNT", literal("CASE WHEN push_status = 'failed' THEN 1 END")),
            "pushFailed",
          ],
          [
            fn(
              "COUNT",
              literal(
                "CASE WHEN (status = 'processing' AND lease_expires_at < NOW()) OR (realtime_status = 'processing' AND realtime_lease_expires_at < NOW()) OR (push_status = 'processing' AND push_lease_expires_at < NOW()) THEN 1 END",
              ),
            ),
            "stuck",
          ],
        ],
        where,
        raw: true,
      }),
    ]);
    return {
      sourceEvents,
      persistedNotifications,
      statuses: { completed: Number((row as any)?.persistenceCompleted ?? 0) },
      realtime: {
        completed: Number((row as any)?.realtimeCompleted ?? 0),
        failed: Number((row as any)?.realtimeFailed ?? 0),
      },
      push: {
        completed: Number((row as any)?.pushCompleted ?? 0),
        failed: Number((row as any)?.pushFailed ?? 0),
      },
      fanout: {},
      stuck: Number((row as any)?.stuck ?? 0),
    };
  }
}

export const notificationMonitoringRepository =
  new NotificationMonitoringRepository();
