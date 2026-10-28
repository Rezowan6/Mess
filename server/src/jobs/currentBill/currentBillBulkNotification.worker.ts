import sequelize from "@/configs/db.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { Op } from "sequelize";

import { CurrentBillBulkOutbox } from "@/modules/currentBill/currentBillBulkOutbox.model.js";
import { Notification as NotificationType } from "@/modules/notification/notification.interface.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { getAppDate } from "@/utils/date.util.js";

const LOCK_TIMEOUT_MS = 60_000;
const MAX_ATTEMPTS = 10;

export const startCurrentBillBulkNotificationWorker = (): void => {
  cron.schedule(
    "*/3 * * * * *",
    async () => {
      try {
        await processNextOutboxEvent();
      } catch (error) {
        logger.error({ error }, "Current bill outbox worker failed");
      }
    },
    {
      name: "current-bill-bulk-notification-worker",
      noOverlap: true,
    },
  );
};

async function processNextOutboxEvent(): Promise<void> {
  const event = await sequelize.transaction(async (transaction) => {
    const staleLock = new Date(Date.now() - LOCK_TIMEOUT_MS);

    const outbox = await CurrentBillBulkOutbox.findOne({
      where: {
        status: {
          [Op.in]: ["pending", "notification_created"],
        },
        [Op.or]: [{ lockedAt: null }, { lockedAt: { [Op.lt]: staleLock } }],
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!outbox) return null;

    if (outbox.attempts >= MAX_ATTEMPTS) {
      await outbox.update(
        {
          status: "failed",
          lockedAt: null,
          lastError: "Maximum delivery attempts exceeded.",
        },
        { transaction },
      );

      return null;
    }

    await outbox.update(
      {
        lockedAt: new Date(),
        attempts: outbox.attempts + 1,
      },
      { transaction },
    );

    let notificationId = outbox.notificationId;

    if (outbox.status === "pending") {
      const notification = await NotificationModel.create(
        {
          tenantId: outbox.tenantId,
          userId: outbox.userId,
          createdBy: outbox.createdBy,
          mealSessionId: null,
          title: "Current-bill Added",
          message: `Your current bill of ৳ ${Number(outbox.amount).toFixed(2)} for ${outbox.month}/${outbox.year} has been added to your account.`,
          type: NotificationType.CURRENT_BILL_ADDED,
          isRead: false,
        },
        { transaction },
      );

      notificationId = notification.id;

      await outbox.update(
        {
          notificationId,
          status: "notification_created",
          notificationCreatedAt: getAppDate(),
          lastError: null,
        },
        { transaction },
      );
    }

    if (!notificationId) {
      throw new Error(`Outbox event ${outbox.id} has no notification ID`);
    }

    const notification = await NotificationModel.findByPk(notificationId, {
      transaction,
    });

    if (!notification) {
      throw new Error(`Notification ${notificationId} was not found`);
    }

    return {
      outboxId: outbox.id,
      tenantId: outbox.tenantId,
      userId: outbox.userId,
      notification,
    };
  });

  if (!event) return;

  try {
    socketService.emitToTenantUser(
      event.tenantId,
      event.userId,
      SocketEvent.NOTIFICATION,
      event.notification,
    );

    socketService.emitToTenantUser(
      event.tenantId,
      event.userId,
      SocketEvent.DATA_UPDATED,
      {
        resource: RealtimeResource.CURRENT_BILL,
        action: RealtimeAction.CREATED,
        tenantId: event.tenantId,
        userId: event.userId,
      },
    );

    await CurrentBillBulkOutbox.update(
      {
        status: "completed",
        completedAt: new Date(),
        lockedAt: null,
        lastError: null,
      },
      {
        where: {
          id: event.outboxId,
          status: "notification_created",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message.slice(0, 4000)
        : "Unknown Socket.IO delivery error";

    await CurrentBillBulkOutbox.update(
      {
        lockedAt: null,
        lastError: message,
        ...(((await CurrentBillBulkOutbox.findByPk(event.outboxId))?.attempts ??
          MAX_ATTEMPTS) >= MAX_ATTEMPTS
          ? { status: "failed" as const }
          : {}),
      },
      {
        where: {
          id: event.outboxId,
          status: "notification_created",
        },
      },
    );

    logger.error(
      {
        error,
        outboxId: event.outboxId,
        tenantId: event.tenantId,
        userId: event.userId,
      },
      "Current bill notification event delivery failed",
    );
  }
}
