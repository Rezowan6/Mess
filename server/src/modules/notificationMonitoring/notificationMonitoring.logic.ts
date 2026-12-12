import {
  GeneralNotificationMonitoringStage,
  MealNotificationMonitoringStage,
  NotificationMonitoringAggregateStatus as Aggregate,
  NotificationMonitoringStageStatus as Status,
  NotificationMonitoringSource,
  type NotificationMonitoringDiagnostic,
  type NotificationMonitoringRecord,
  type NotificationMonitoringStage,
  type NotificationMonitoringStageDto,
  type NotificationMonitoringRetryEligibility,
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

export const diagnoseError = (
  error: unknown,
): NotificationMonitoringDiagnostic => {
  const text = sanitizeError(error)?.toLowerCase() ?? "";
  if (/maximum .*attempts|exhausted/.test(text))
    return {
      category: "exhausted_attempts",
      retryable: false,
      suggestedAction:
        "Investigate the failure before changing retry configuration.",
      requiresConfigurationChange: false,
      requiresDataRepair: false,
    };
  if (/vapid|configuration|provider credential|invalid key/.test(text))
    return {
      category: "invalid_configuration",
      retryable: false,
      suggestedAction:
        "Correct server/provider configuration; no automatic repair was performed.",
      requiresConfigurationChange: true,
      requiresDataRepair: false,
    };
  if (/subscription/.test(text) && /no active|expired|not found/.test(text))
    return {
      category: "no_active_push_subscription",
      retryable: false,
      suggestedAction:
        "Verify the member has an active subscription; no automatic repair was performed.",
      requiresConfigurationChange: false,
      requiresDataRepair: false,
    };
  if (/timeout|network|temporar|rate limit|econn|provider/.test(text))
    return {
      category: "temporary_provider",
      retryable: true,
      suggestedAction: "Retry only when the stage is otherwise eligible.",
      requiresConfigurationChange: false,
      requiresDataRepair: false,
    };
  if (/payload|unsupported|invalid .*data/.test(text))
    return {
      category: "invalid_payload",
      retryable: false,
      suggestedAction:
        "Inspect and correct the source payload; no automatic repair was performed.",
      requiresConfigurationChange: false,
      requiresDataRepair: true,
    };
  if (
    /notification|tenant|member|reference|recipient/.test(text) &&
    /missing|not found|mismatch/.test(text)
  )
    return {
      category: "missing_reference",
      retryable: false,
      suggestedAction:
        "Investigate the missing reference; no automatic repair was performed.",
      requiresConfigurationChange: false,
      requiresDataRepair: true,
    };
  if (/database|persist|sql|deadlock/.test(text))
    return {
      category: "database_persistence",
      retryable: false,
      suggestedAction: "Investigate database state before retrying.",
      requiresConfigurationChange: false,
      requiresDataRepair: true,
    };
  if (/lease|worker/.test(text))
    return {
      category: "expired_lease",
      retryable: true,
      suggestedAction: "Retry only after confirming the worker is available.",
      requiresConfigurationChange: false,
      requiresDataRepair: false,
    };
  return {
    category: "unknown",
    retryable: false,
    suggestedAction:
      "Investigate the sanitized error; no automatic repair was performed.",
    requiresConfigurationChange: false,
    requiresDataRepair: false,
  };
};

export interface RetryStateInput {
  source: NotificationMonitoringSource;
  stage: NotificationMonitoringStage;
  status: string | null | undefined;
  attempts: number;
  maxAttempts: number;
  leaseExpiresAt: Date | null | undefined;
  notificationId?: number | null;
  persistenceCompleted?: boolean;
  supported?: boolean;
  now?: Date;
}
export const evaluateRetryEligibility = (
  input: RetryStateInput,
): NotificationMonitoringRetryEligibility => {
  const now = input.now ?? new Date();
  if (input.supported === false || !isStageSupported(input.source, input.stage))
    return { eligible: false, reason: "not_applicable" };
  if (["completed", "skipped", "not_applicable"].includes(input.status ?? ""))
    return {
      eligible: false,
      reason:
        input.status === "completed" ? "already_completed" : "not_applicable",
    };
  if (
    input.status === "processing" &&
    input.leaseExpiresAt &&
    input.leaseExpiresAt.getTime() > now.getTime()
  )
    return { eligible: false, reason: "active_lease" };
  if (input.status === "pending")
    return { eligible: false, reason: "already_queued" };
  if (input.attempts >= input.maxAttempts)
    return { eligible: false, reason: "max_attempts_reached" };
  if (
    (input.stage === "realtime" || input.stage === "push") &&
    (!input.persistenceCompleted || input.notificationId == null)
  )
    return { eligible: false, reason: "dependency_not_completed" };
  if (input.stage === "persistence" && input.notificationId != null)
    return { eligible: false, reason: "notification_already_exists" };
  return { eligible: true, reason: "eligible" };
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

export const retryBatchItemKey = (item: {
  source: string;
  sourceEventId: string;
  stage: string;
}) => `${item.source}:${item.sourceEventId}:${item.stage}`;
