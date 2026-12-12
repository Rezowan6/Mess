import {
  GeneralNotificationMonitoringStage,
  MealNotificationMonitoringStage,
  NotificationMonitoringAggregateStatus as Aggregate,
  NotificationMonitoringStageStatus as Status,
  NotificationMonitoringSource,
  type NotificationMonitoringRecord,
  type NotificationMonitoringStage,
  type NotificationMonitoringStageDto,
} from "./notificationMonitoring.interface.js";

export const getStagesForSource = (
  source: NotificationMonitoringSource,
): readonly NotificationMonitoringStage[] =>
  source === NotificationMonitoringSource.GENERAL
    ? Object.values(GeneralNotificationMonitoringStage)
    : Object.values(MealNotificationMonitoringStage);

export const isStageSupported = (
  source: NotificationMonitoringSource,
  stage: NotificationMonitoringStage,
): boolean => getStagesForSource(source).includes(stage);

export const sanitizeError = (error: unknown): string | null => {
  if (!error) return null;
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/[\r\n\t]+/g, " ").slice(0, 500);
};

export const normalizeStage = (
  status: string | null | undefined,
  attempts: number,
  error: unknown,
  availableAt: Date | null,
  leaseExpiresAt: Date | null,
  completedAt: Date | null,
  now = new Date(),
): NotificationMonitoringStageDto => {
  const normalizedStatus =
    status === "notification_created" ? Status.PROCESSING : status;
  const normalized = Object.values(Status).includes(normalizedStatus as never)
    ? (normalizedStatus as NotificationMonitoringStageDto["status"])
    : Status.UNKNOWN;
  const stuck =
    normalized === Status.PROCESSING &&
    !!leaseExpiresAt &&
    leaseExpiresAt.getTime() < now.getTime();
  return {
    status: normalized,
    ...(status && status !== normalized ? { rawStatus: status } : {}),
    attempts,
    lastError: sanitizeError(error),
    availableAt,
    leaseExpiresAt,
    completedAt,
    stuck,
    stuckReason: stuck ? "expired_processing_lease" : null,
  };
};

export const aggregateStatus = (
  source: NotificationMonitoringSource,
  stages: Record<string, NotificationMonitoringStageDto>,
) => {
  const relevant = getStagesForSource(source)
    .map((name) => stages[name])
    .filter((item): item is NotificationMonitoringStageDto => Boolean(item));
  if (relevant.some((item) => item.status === Status.PROCESSING))
    return Aggregate.PROCESSING;
  const failed = relevant.some((item) => item.status === Status.FAILED);
  const success = relevant.filter(
    (item) =>
      item.status === Status.COMPLETED ||
      item.status === Status.SKIPPED ||
      item.status === Status.NOT_APPLICABLE,
  ).length;
  const pending = relevant.some(
    (item) => item.status === Status.PENDING || item.status === Status.UNKNOWN,
  );
  if (
    stages.persistence?.status === Status.COMPLETED &&
    failed &&
    !stages.fanout?.status?.includes("failed")
  )
    return Aggregate.COMPLETED_WITH_DELIVERY_ISSUE;
  if (failed && success > 0) return Aggregate.PARTIALLY_FAILED;
  if (failed && !pending) return Aggregate.FAILED;
  if (pending) return Aggregate.PENDING;
  return Aggregate.COMPLETED;
};

export const compareRecords = (
  a: Pick<
    NotificationMonitoringRecord,
    "createdAt" | "source" | "sourceEventId"
  >,
  b: Pick<
    NotificationMonitoringRecord,
    "createdAt" | "source" | "sourceEventId"
  >,
  order: "ASC" | "DESC",
): number => {
  const time = a.createdAt.getTime() - b.createdAt.getTime();
  if (time !== 0) return order === "ASC" ? time : -time;
  const id = BigInt(a.sourceEventId) - BigInt(b.sourceEventId);
  if (id !== 0n) return order === "ASC" ? (id < 0n ? -1 : 1) : id < 0n ? 1 : -1;
  return order === "ASC"
    ? a.source.localeCompare(b.source)
    : b.source.localeCompare(a.source);
};

export const mergeAndPage = <
  T extends Pick<
    NotificationMonitoringRecord,
    "createdAt" | "source" | "sourceEventId"
  >,
>(
  records: T[],
  page: number,
  limit: number,
  order: "ASC" | "DESC",
) => {
  const sorted = [...records].sort((a, b) => compareRecords(a, b, order));
  return {
    rows: sorted.slice((page - 1) * limit, page * limit),
    total: sorted.length,
  };
};
