import {
  GeneralNotificationMonitoringStage,
  MealNotificationMonitoringStage,
  NotificationMonitoringSource,
  type NotificationMonitoringStage,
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
