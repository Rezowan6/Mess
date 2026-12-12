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
  | GeneralNotificationMonitoringStage
  | MealNotificationMonitoringStage;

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

export interface NotificationMonitoringSourceIdentifier {
  source: NotificationMonitoringSource;
  sourceEventId: string;
}

export interface NotificationMonitoringQuery {
  source: NotificationMonitoringSourceFilter;
  tenantId?: number | undefined;
  userId?: number | undefined;
  notificationType?: string | undefined;
  aggregateStatus?: NotificationMonitoringAggregateStatus | undefined;
  stage?: NotificationMonitoringStage | undefined;
  stageStatus?: NotificationMonitoringStageStatus | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
}

export interface NotificationMonitoringRetryEligibility {
  eligible: boolean;
  reason:
    | "eligible"
    | "already_completed"
    | "not_applicable"
    | "active_lease"
    | "already_queued"
    | "max_attempts_reached"
    | "dependency_not_completed"
    | "notification_already_exists"
    | "source_record_not_found";
  category?: string;
  suggestedAction?: string;
  requiresConfigurationChange?: boolean;
  requiresDataRepair?: boolean;
}

export interface NotificationMonitoringDiagnostic {
  category:
    | "no_active_push_subscription"
    | "invalid_configuration"
    | "temporary_provider"
    | "database_persistence"
    | "missing_reference"
    | "invalid_payload"
    | "exhausted_attempts"
    | "expired_lease"
    | "unknown";
  retryable: boolean;
  suggestedAction: string;
  requiresConfigurationChange: boolean;
  requiresDataRepair: boolean;
}

export interface NotificationMonitoringStageDto {
  status: NotificationMonitoringStageStatus;
  rawStatus?: string;
  attempts: number;
  lastError: string | null;
  availableAt: Date | null;
  leaseExpiresAt: Date | null;
  completedAt: Date | null;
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
  createdAt: Date;
  updatedAt: Date;
  aggregateStatus: NotificationMonitoringAggregateStatus;
  stages: Record<string, NotificationMonitoringStageDto>;
  mealRequestId?: number | null;
  mealSessionId?: number | null;
  eventType?: string;
  audience?: string;
  parentEventId?: number | null;
}
