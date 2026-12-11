import { ApiError } from "@/utils/ApiError.js";
import type {
  NotificationMonitoringQuery,
  NotificationMonitoringSourceIdentifier,
} from "./notificationMonitoring.interface.js";

class NotificationMonitoringService {
  private readModelNotReady(): never {
    throw new ApiError(
      501,
      "Notification monitoring read model is not implemented in this phase.",
    );
  }

  getOverview(_actorId: number, _query: NotificationMonitoringQuery): never {
    return this.readModelNotReady();
  }

  getNotifications(
    _actorId: number,
    _query: NotificationMonitoringQuery,
  ): never {
    return this.readModelNotReady();
  }

  getNotification(
    _actorId: number,
    _identifier: NotificationMonitoringSourceIdentifier,
  ): never {
    return this.readModelNotReady();
  }

  getTenantSummary(_actorId: number, _tenantId: number): never {
    return this.readModelNotReady();
  }

  getMemberHistory(_actorId: number, _userId: number): never {
    return this.readModelNotReady();
  }
}

export const notificationMonitoringService =
  new NotificationMonitoringService();
