import { ApiError } from "@/utils/ApiError.js";

import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import { pushService } from "../pushSubscription/push.service.js";
import {
  ICreateNotification,
  INotificationContext,
  INotificationPaginationContext,
} from "./notification.interface.js";
import { notificationRepository } from "./notification.repository.js";

type PushDispatchInput = Pick<
  ICreateNotification,
  "tenantId" | "userId" | "mealSessionId" | "title" | "message" | "type"
>;

const urlByType: Record<string, string> = {
  DEPOSIT: "/deposits",
  NOTICE: "/notices",
};

class NotificationService {
  /**
   * Internal use only
   * Expense, Payment, Invite, Meal Request ইত্যাদি module থেকে call হবে
   */

  private async dispatchPush({
    tenantId,
    userId,
    mealSessionId,
    title,
    message,
    type,
  }: PushDispatchInput): Promise<void> {
    try {
      await pushService.sendToUser(userId, {
        title,
        body: message,
        type,
        url: urlByType[type] ?? "/notifications",
        tenantId,
        mealSessionId,
      });
    } catch (error) {
      logger.error(
        {
          error,
          tenantId,
          userId,
          notificationType: type,
        },
        "Push notification dispatch failed",
      );
    }
  }

  async create({
    tenantId,
    userId,
    createdBy,
    mealSessionId,
    title,
    message,
    type,
  }: ICreateNotification) {
    // Persist the notification before dispatching external events.
    const notification = await notificationRepository.create({
      tenantId,
      userId,
      createdBy,
      mealSessionId,
      title,
      message,
      type,
    });

    // Keep Socket.IO delivery isolated from push delivery.
    try {
      socketService.emitToTenantUser(
        tenantId,
        userId,
        SocketEvent.NOTIFICATION,
        notification,
      );
    } catch (error) {
      logger.error(
        {
          error,
          tenantId,
          userId,
          notificationType: type,
        },
        "Failed to emit real-time notification",
      );
    }

    // Best-effort push: do not block the returned notification.
    void this.dispatchPush({
      tenantId,
      userId,
      mealSessionId,
      title,
      message,
      type,
    });

    return notification;
  }

  async getAll({
    tenantId,
    userId,
    mealSessionId,
    pagination,
  }: INotificationPaginationContext) {
    return await notificationRepository.getAll({
      tenantId,
      userId,
      mealSessionId,
      pagination,
    });
  }

  async getUnreadCount({
    tenantId,
    userId,
    mealSessionId,
  }: INotificationContext) {
    const count = await notificationRepository.getUnreadCount({
      tenantId,
      userId,
      mealSessionId,
    });

    return {
      count,
    };
  }

  async findById(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    const notification = await notificationRepository.getById(id, {
      tenantId,
      userId,
      mealSessionId,
    });

    if (!notification) {
      throw new ApiError(404, "Notification not found.");
    }

    return notification;
  }

  async markAsRead(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    await this.findById(id, { tenantId, userId, mealSessionId });

    await notificationRepository.markAsRead(id, {
      tenantId,
      userId,
      mealSessionId,
    });

    return null;
  }

  async markAllAsRead({
    tenantId,
    userId,
    mealSessionId,
  }: INotificationContext) {
    await notificationRepository.markAllAsRead({
      tenantId,
      userId,
      mealSessionId,
    });

    return null;
  }

  async delete(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    await this.findById(id, { tenantId, userId, mealSessionId });

    await notificationRepository.remove(id, {
      tenantId,
      userId,
      mealSessionId,
    });

    return null;
  }
}

export const notificationService = new NotificationService();
