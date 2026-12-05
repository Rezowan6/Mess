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
import { membershipRepository } from "../tenantMembership/tenantMembership.repository.js";

type PushDispatchInput = Pick<
  ICreateNotification,
  "tenantId" | "userId" | "mealSessionId" | "title" | "message" | "type"
>;

/**
 * Keep these paths aligned with the actual client router. Unknown notification
 * types intentionally fall back to the notification inbox.
 */
const urlByType: Readonly<Record<string, string>> = {
  MEMBER_JOINED: "/users",
  ROLE_UPDATED: "/users",
  MEAL_REQUEST: "/meal-request",
  MEAL_REJECTED: "/meal-request",
  MEAL_REQUEST_CREATED: "/meal-request",
  MEAL_REQUEST_APPROVED: "/meal-request",
  EXPENSE_CREATED: "/expenses",
  PAYMENT_SUCCESS: "/payments",
  DEPOSIT_ADDED: "/deposits",
  DEPOSIT_UPDATED: "/deposits",
  DEPOSIT_DELETED: "/deposits",
  SETTLEMENT_CREATED: "/settlements",
  SETTLEMENT_UPDATED: "/settlements",
  SETTLEMENT_DELETED: "/settlements",
  CURRENT_BILL_ADDED: "/current-bills",
  CURRENT_BILL_UPDATED: "/current-bills",
  CURRENT_BILL_DELETED: "/current-bills",
  CURRENT_BILL_RESTORED: "/current-bills",
  KHALA_BILL_ADDED: "/khala-bills",
  KHALA_BILL_UPDATED: "/khala-bills",
  KHALA_BILL_DELETED: "/khala-bills",
  KHALA_BILL_RESTORED: "/khala-bills",
  NOTICE: "/notices",
  SYSTEM: "/notifications",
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

    this.dispatchPersisted(notification);

    return notification;
  }

  dispatchPersisted(notification: {
    tenantId: number;
    userId: number;
    mealSessionId: number | null;
    title: string;
    message: string;
    type: string;
  }): void {
    // Keep Socket.IO delivery isolated from push delivery.
    try {
      socketService.emitToTenantUser(
        notification.tenantId,
        notification.userId,
        SocketEvent.NOTIFICATION,
        notification,
      );
    } catch (error) {
      logger.error(
        {
          error,
          tenantId: notification.tenantId,
          userId: notification.userId,
          notificationType: notification.type,
        },
        "Failed to emit real-time notification",
      );
    }

    // Best-effort push: do not block the returned notification.
    void this.dispatchPush({
      tenantId: notification.tenantId,
      userId: notification.userId,
      mealSessionId: notification.mealSessionId,
      title: notification.title,
      message: notification.message,
      type: notification.type,
    });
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

  async getUnreadCount(context: INotificationContext) {
    return notificationRepository.getUnreadCount(context);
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

  public async notifyActiveMembers({
    tenantId,
    mealSessionId,
    createdBy,
    title,
    message,
    type,
  }: {
    tenantId: number;
    mealSessionId: number;
    createdBy: number;
    title: string;
    message: string;
    type: string;
  }) {
    const members = await membershipRepository.findActiveMembers(tenantId);

    const uniqueUserIds = [...new Set(members.map((member) => member.userId))];

    await Promise.all(
      uniqueUserIds.map(async (userId) => {
        try {
          await notificationService.create({
            tenantId,
            userId,
            createdBy,
            mealSessionId,
            title,
            message,
            type,
          });
        } catch (error) {
          logger.error(
            { error, tenantId, userId },
            "Rice notification creation failed",
          );
        }
      }),
    );
  }
}

export const notificationService = new NotificationService();
