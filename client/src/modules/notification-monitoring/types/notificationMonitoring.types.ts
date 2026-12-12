export const NotificationMonitoringSource = {
  GENERAL: "general",
  MEAL: "meal",
} as const;

export type NotificationMonitoringSource =
  (typeof NotificationMonitoringSource)[keyof typeof NotificationMonitoringSource];

export const NotificationMonitoringSourceFilter = {
  ALL: "all",
  ...NotificationMonitoringSource,
} as const;

export type NotificationMonitoringSourceFilter =
  (typeof NotificationMonitoringSourceFilter)[keyof typeof NotificationMonitoringSourceFilter];

export const GeneralNotificationMonitoringStage = {
  FANOUT: "fanout",
  PERSISTENCE: "persistence",
  REALTIME: "realtime",
  PUSH: "push",
} as const;

export type GeneralNotificationMonitoringStage =
  (typeof GeneralNotificationMonitoringStage)[keyof typeof GeneralNotificationMonitoringStage];

export const MealNotificationMonitoringStage = {
  PERSISTENCE: "persistence",
  REALTIME: "realtime",
  PUSH: "push",
} as const;

export type MealNotificationMonitoringStage =
  (typeof MealNotificationMonitoringStage)[keyof typeof MealNotificationMonitoringStage];

export type NotificationMonitoringStage =
  GeneralNotificationMonitoringStage | MealNotificationMonitoringStage;

export const NotificationMonitoringAggregateStatus = {
  PROCESSING: "processing",
  PENDING: "pending",
  PARTIALLY_FAILED: "partially_failed",
  FAILED: "failed",
  COMPLETED: "completed",
  COMPLETED_WITH_DELIVERY_ISSUE: "completed_with_delivery_issue",
} as const;

export type NotificationMonitoringAggregateStatus =
  (typeof NotificationMonitoringAggregateStatus)[keyof typeof NotificationMonitoringAggregateStatus];

export const NotificationMonitoringStageStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
  SKIPPED: "skipped",
  NOT_APPLICABLE: "not_applicable",
  UNKNOWN: "unknown",
} as const;

export type NotificationMonitoringStageStatus =
  (typeof NotificationMonitoringStageStatus)[keyof typeof NotificationMonitoringStageStatus];

export interface NotificationMonitoringStageDto {
  status: NotificationMonitoringStageStatus;
  rawStatus?: string;
  attempts: number;
  lastError: string | null;
  availableAt: string | null;
  leaseExpiresAt: string | null;
  completedAt: string | null;
  stuck: boolean;
  stuckReason: "expired_processing_lease" | null;
}

export interface NotificationMonitoringRecord {
  source: NotificationMonitoringSource;
  sourceEventId: string;
  eventKey: string;
  tenantId: number;
  userId: number | null;
  notificationId: number | null;
  notificationType: string;
  title: string;
  message: string;
  createdAt: string;
  updatedAt: string;
  aggregateStatus: NotificationMonitoringAggregateStatus;
  stages: Record<string, NotificationMonitoringStageDto>;
  mealRequestId?: number | null;
  mealSessionId?: number | null;
  eventType?: string;
  audience?: string;
  parentEventId?: number | null;
}

export interface NotificationMonitoringQuery {
  source: NotificationMonitoringSourceFilter;
  tenantId?: number;
  userId?: number;
  notificationType?: string;
  aggregateStatus?: NotificationMonitoringAggregateStatus;
  stage?: NotificationMonitoringStage;
  stageStatus?: NotificationMonitoringStageStatus;
  startDate?: string;
  endDate?: string;
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
}

export interface NotificationMonitoringListResponse {
  rows: NotificationMonitoringRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NotificationMonitoringOverview {
  countingUnits: {
    sourceEvents: number;
    persistedNotifications: number;
  };
  totals: {
    sourceEvents: number;
    persistedNotifications: number;
    stuck: number;
  };
  bySource: {
    general: {
      sourceEvents: number;
      persistedNotifications: number;
      statuses: { completed: number };
      realtime: { completed: number; failed: number };
      push: { completed: number; failed: number };
      stuck: number;
      fanout: { pending: number; failed: number };
    };
    meal: {
      sourceEvents: number;
      persistedNotifications: number;
      statuses: { completed: number };
      realtime: { completed: number; failed: number };
      push: { completed: number; failed: number };
      stuck: number;
    };
  };
}

export interface NotificationMonitoringRetryEligibility {
  eligible: boolean;
  reason: string;
  category?: string;
  suggestedAction?: string;
  requiresConfigurationChange?: boolean;
  requiresDataRepair?: boolean;
}

export interface NotificationMonitoringDetailResponse extends NotificationMonitoringRecord {
  retryEligibility?: NotificationMonitoringRetryEligibility;
}

export interface NotificationMonitoringTenantSummary {
  tenantId: number;
  general: number;
  meal: number;
}

export interface NotificationMonitoringTenantSummaryListResponse {
  rows: NotificationMonitoringTenantSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NotificationMonitoringRetryStageResponse {
  accepted: boolean;
  source: NotificationMonitoringSource;
  sourceEventId: string;
  stage: NotificationMonitoringStage;
  status: string;
  attempts: number;
  auditReference: string;
}

export interface NotificationMonitoringRetryBatchItemResult {
  source: NotificationMonitoringSource;
  sourceEventId: string;
  stage: NotificationMonitoringStage;
  accepted: boolean;
  rejected: boolean;
  alreadyQueued: boolean;
  reason?: string;
  auditReference?: string;
}

export interface NotificationMonitoringRetryBatchResponse {
  accepted: number;
  rejected: number;
  alreadyQueued: number;
  results: NotificationMonitoringRetryBatchItemResult[];
}
