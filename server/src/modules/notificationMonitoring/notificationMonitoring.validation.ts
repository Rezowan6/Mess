import { z } from "zod";
import {
  GeneralNotificationMonitoringStage,
  MealNotificationMonitoringStage,
  NotificationMonitoringAggregateStatus,
  NotificationMonitoringSource,
  NotificationMonitoringSourceFilter,
  NotificationMonitoringStageStatus,
  type NotificationMonitoringAggregateStatus as NotificationMonitoringAggregateStatusValue,
  type NotificationMonitoringStageStatus as NotificationMonitoringStageStatusValue,
} from "./notificationMonitoring.interface.js";

const positiveId = z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const sourceEventId = z
  .string()
  .regex(/^[1-9]\d{0,19}$/, "ID must be a positive integer");
const dateQuery = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .optional();

const pagination = {
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
};

export const notificationMonitoringListQuerySchema = z
  .strictObject({
    ...pagination,
    source: z
      .enum([
        NotificationMonitoringSourceFilter.ALL,
        NotificationMonitoringSource.GENERAL,
        NotificationMonitoringSource.MEAL,
      ])
      .default(NotificationMonitoringSourceFilter.ALL),
    tenantId: positiveId.optional(),
    userId: positiveId.optional(),
    notificationType: z.string().trim().min(1).max(100).optional(),
    aggregateStatus: z
      .enum(
        Object.values(NotificationMonitoringAggregateStatus) as [
          NotificationMonitoringAggregateStatusValue,
          ...NotificationMonitoringAggregateStatusValue[],
        ],
      )
      .optional(),
    stage: z
      .enum([
        GeneralNotificationMonitoringStage.FANOUT,
        GeneralNotificationMonitoringStage.PERSISTENCE,
        GeneralNotificationMonitoringStage.REALTIME,
        GeneralNotificationMonitoringStage.PUSH,
      ])
      .optional(),
    stageStatus: z
      .enum(
        Object.values(NotificationMonitoringStageStatus) as [
          NotificationMonitoringStageStatusValue,
          ...NotificationMonitoringStageStatusValue[],
        ],
      )
      .optional(),
    startDate: dateQuery,
    endDate: dateQuery,
  })
  .superRefine((value, ctx) => {
    if ((value.page - 1) * value.limit >= 1_000) {
      ctx.addIssue({
        code: "custom",
        path: ["page"],
        message: "Page is beyond the bounded monitoring window.",
      });
    }
    if (value.startDate && value.endDate && value.startDate > value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after start date.",
      });
    }

    if (
      value.source === NotificationMonitoringSource.MEAL &&
      value.stage === "fanout"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["stage"],
        message: "Meal notifications do not have a fanout stage.",
      });
    }
  });

export const notificationMonitoringSourceEventParamSchema = z.strictObject({
  source: z.enum([
    NotificationMonitoringSource.GENERAL,
    NotificationMonitoringSource.MEAL,
  ]),
  sourceEventId,
});

export const notificationMonitoringStageParamSchema =
  notificationMonitoringSourceEventParamSchema
    .extend({
      stage: z.enum([
        GeneralNotificationMonitoringStage.FANOUT,
        GeneralNotificationMonitoringStage.PERSISTENCE,
        GeneralNotificationMonitoringStage.REALTIME,
        GeneralNotificationMonitoringStage.PUSH,
      ]),
    })
    .superRefine((value, ctx) => {
      if (
        value.source === NotificationMonitoringSource.MEAL &&
        value.stage === "fanout"
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["stage"],
          message: "Meal notifications do not have a fanout stage.",
        });
      }
    });

const retryBatchItemSchema = z.strictObject({
  source: z.enum([
    NotificationMonitoringSource.GENERAL,
    NotificationMonitoringSource.MEAL,
  ]),
  sourceEventId,
  stage: z.enum([
    GeneralNotificationMonitoringStage.FANOUT,
    GeneralNotificationMonitoringStage.PERSISTENCE,
    GeneralNotificationMonitoringStage.REALTIME,
    GeneralNotificationMonitoringStage.PUSH,
  ]),
});

export const notificationMonitoringRetryBatchSchema = z
  .strictObject({
    items: z.array(retryBatchItemSchema).min(1).max(20),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.items.forEach((item, index) => {
      const key = `${item.source}:${item.sourceEventId}:${item.stage}`;
      if (seen.has(key))
        ctx.addIssue({
          code: "custom",
          path: ["items", index],
          message: "Duplicate retry item.",
        });
      seen.add(key);
      if (
        item.source === NotificationMonitoringSource.MEAL &&
        item.stage === "fanout"
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "stage"],
          message: "Meal notifications do not have a fanout stage.",
        });
      }
    });
  });

export type NotificationMonitoringRetryBatch = z.infer<
  typeof notificationMonitoringRetryBatchSchema
>;

export const notificationMonitoringTenantParamSchema = z.strictObject({
  tenantId: positiveId,
});

export const notificationMonitoringUserParamSchema = z.strictObject({
  userId: positiveId,
});

export type NotificationMonitoringListQuery = z.infer<
  typeof notificationMonitoringListQuerySchema
>;
