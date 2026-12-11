import { randomUUID } from "node:crypto";
import { ApiError } from "@/utils/ApiError.js";

import { logger } from "@/utils/logger.js";
import type {
  ICreateNotification,
  INotificationContext,
  INotificationPaginationContext,
} from "./notification.interface.js";
import { notificationRepository } from "./notification.repository.js";
import { notificationOutboxRepository } from "./notificationOutbox.repository.js";

class NotificationService {
  /**
   * Internal use only
   * Expense, Payment, Invite, Meal Request ইত্যাদি module থেকে call হবে
   */

  async create(input: ICreateNotification): Promise<void> {
    await notificationOutboxRepository.enqueueUser({
      eventKey: input.eventKey ?? `notification:${randomUUID()}`,
      tenantId: input.tenantId,
      userId: input.userId,
      createdBy: input.createdBy,
      mealSessionId: input.mealSessionId,
      title: input.title,
      message: input.message,
      notificationType: input.type,
      dataUpdatedResource: input.dataUpdatedResource ?? null,
      dataUpdatedAction: input.dataUpdatedAction ?? null,
      transaction: input.transaction ?? null,
    });
  }

  async createMany({
    eventKeyPrefix,
    tenantId,
    userIds,
    createdBy,
    mealSessionId,
    title,
    message,
    messageByUserId,
    type,
  }: {
    eventKeyPrefix: string;
    tenantId: number;
    userIds: number[];
    createdBy: number;
    mealSessionId: number | null;
    title: string;
    message: string;
    messageByUserId?: (userId: number) => string;
    type: string;
  }): Promise<void> {
    await notificationOutboxRepository.enqueueUsers({
      eventKeyPrefix,
      tenantId,
      userIds,
      createdBy,
      mealSessionId,
      title,
      message,
      notificationType: type,
      ...(messageByUserId ? { messageByUserId } : {}),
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
    eventKey,
    tenantId,
    mealSessionId,
    createdBy,
    title,
    message,
    type,
    transaction,
  }: {
    eventKey?: string;
    tenantId: number;
    mealSessionId: number | null;
    createdBy: number;
    title: string;
    message: string;
    type: string;
    transaction?: ICreateNotification["transaction"];
  }) {
    try {
      await notificationOutboxRepository.enqueueActiveTenantMembers({
        eventKey: eventKey ?? `notification-fanout:${randomUUID()}`,
        tenantId,
        mealSessionId,
        createdBy,
        title,
        message,
        notificationType: type,
        transaction: transaction ?? null,
      });
    } catch (error) {
      if (transaction) throw error;
      logger.error(
        { error, tenantId, mealSessionId, notificationType: type },
        "Failed to enqueue tenant notification fan-out",
      );
    }
  }
}

export const notificationService = new NotificationService();
