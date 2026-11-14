import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { appTime } from "@/configs/time.js";
import sequelize from "@/configs/db.js";
import {
  MealRequestAutomationOutbox,
  MealRequestAutomationOutboxStatus as OutboxStatus,
} from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { Notification } from "@/modules/notification/notification.interface.js";
import { notificationService } from "@/modules/notification/notification.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { Op } from "sequelize";

const MAX_ATTEMPTS = 5;
const LEASE_SECONDS = 60;

let workerTask: ReturnType<typeof cron.schedule> | null = null;
let activeCycle: Promise<void> | null = null;

const retryAt = (attempt: number): Date =>
  new Date(Date.now() + Math.min(2 ** attempt * 1_000, 15 * 60 * 1_000));

const renewNotificationLease = (
  eventId: number,
  workerId: string,
): (() => Promise<void>) => {
  let renewal: Promise<void> | null = null;
  const timer = setInterval(() => {
    if (renewal) return;

    renewal = MealRequestAutomationOutbox.update(
      { leaseExpiresAt: new Date(Date.now() + LEASE_SECONDS * 1_000) },
      {
        where: {
          id: eventId,
          lockedBy: workerId,
          status: {
            [Op.in]: [
              OutboxStatus.PROCESSING,
              OutboxStatus.NOTIFICATION_CREATED,
            ],
          },
        },
      },
    )
      .then(([updated]) => {
        if (updated !== 1) {
          throw new Error(
            `Notification outbox lease was lost for event ${eventId}.`,
          );
        }
      })
      .catch((error: unknown) => {
        logger.error(
          { error, eventId, workerId },
          "Meal automation notification lease renewal failed",
        );
      })
      .finally(() => {
        renewal = null;
      });
  }, Math.floor((LEASE_SECONDS * 1_000) / 3));

  return async () => {
    clearInterval(timer);
    if (renewal) await renewal;
  };
};

const processNextNotification = async (): Promise<void> => {
  const workerId = `${hostname().slice(0, 32)}:${process.pid}:${randomUUID()}`;
  const now = new Date();
  let stopLeaseRenewal: (() => Promise<void>) | null = null;

  try {
    const claim = await sequelize.transaction(async (transaction) => {
      const event = await MealRequestAutomationOutbox.findOne({
        where: {
          [Op.or]: [
            {
              status: OutboxStatus.PENDING,
              availableAt: { [Op.lte]: now },
            },
            {
              status: {
                [Op.in]: [
                  OutboxStatus.PROCESSING,
                  OutboxStatus.NOTIFICATION_CREATED,
                ],
              },
              leaseExpiresAt: { [Op.lte]: now },
            },
          ],
        },
        order: [["id", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
        skipLocked: true,
      });

      if (!event) return null;

      if (event.attempts >= MAX_ATTEMPTS) {
        await event.update(
          {
            status: OutboxStatus.FAILED,
            lockedBy: null,
            lockedAt: null,
            leaseExpiresAt: null,
            lastError: "Maximum notification delivery attempts exceeded.",
            completedAt: now,
          },
          { transaction },
        );
        return { failedEventId: event.id };
      }

      await event.update(
        {
          status: OutboxStatus.PROCESSING,
          attempts: event.attempts + 1,
          lockedBy: workerId,
          lockedAt: now,
          leaseExpiresAt: new Date(now.getTime() + LEASE_SECONDS * 1_000),
        },
        { transaction },
      );

      return { eventId: event.id, workerId };
    });

    if (!claim) return;
    if ("failedEventId" in claim) {
      logger.error(
        { eventId: claim.failedEventId },
        "Meal automation notification reached its retry limit",
      );
      return;
    }

    stopLeaseRenewal = renewNotificationLease(claim.eventId, claim.workerId);

    const notification = await sequelize.transaction(async (transaction) => {
      const event = await MealRequestAutomationOutbox.findByPk(
        claim.eventId,
        { transaction, lock: transaction.LOCK.UPDATE },
      );

      if (
        !event ||
        event.status !== OutboxStatus.PROCESSING ||
        event.lockedBy !== claim.workerId
      ) {
        throw new Error(
          `Notification outbox lease was lost for event ${claim.eventId}.`,
        );
      }

      let persistedNotification =
        event.notificationId === null
          ? null
          : await NotificationModel.findByPk(event.notificationId, {
              transaction,
            });

      if (event.notificationId !== null && !persistedNotification) {
        throw new Error(
          `Notification ${event.notificationId} for outbox ${event.id} was not found.`,
        );
      }

      if (!persistedNotification) {
        persistedNotification = await NotificationModel.create(
          {
            tenantId: event.tenantId,
            userId: event.userId,
            createdBy: event.userId,
            mealSessionId: event.mealSessionId,
            title: "Meal Approved",
            message: `Your meal request for ${appTime(event.targetDate).format(
              "DD MMM YYYY",
            )} has been approved and your meal entry has been created.`,
            type: Notification.MEAL_REQUEST_APPROVED,
            isRead: false,
          },
          { transaction },
        );
      }

      await event.update(
        {
          status: OutboxStatus.NOTIFICATION_CREATED,
          notificationId: persistedNotification.id,
          lastError: null,
        },
        { transaction },
      );

      return persistedNotification;
    });

    await notificationService.dispatchPushPersisted(notification);

    const [completed] = await MealRequestAutomationOutbox.update(
      {
        status: OutboxStatus.COMPLETED,
        completedAt: new Date(),
        lockedBy: null,
        lockedAt: null,
        leaseExpiresAt: null,
        lastError: null,
      },
      {
        where: {
          id: claim.eventId,
          status: OutboxStatus.NOTIFICATION_CREATED,
          lockedBy: claim.workerId,
        },
      },
    );

    if (completed !== 1) {
      throw new Error(
        `Notification outbox event ${claim.eventId} could not be completed.`,
      );
    }
  } catch (error) {
    try {
      const event = await MealRequestAutomationOutbox.findOne({
        where: {
          lockedBy: workerId,
          status: {
            [Op.in]: [
              OutboxStatus.PROCESSING,
              OutboxStatus.NOTIFICATION_CREATED,
            ],
          },
        },
      });

      if (event) {
        const terminal = event.attempts >= MAX_ATTEMPTS;
        await event.update({
          status: terminal ? OutboxStatus.FAILED : OutboxStatus.PENDING,
          availableAt: retryAt(event.attempts),
          lockedBy: null,
          lockedAt: null,
          leaseExpiresAt: null,
          lastError:
            error instanceof Error
              ? error.message.slice(0, 4_000)
              : "Unknown error",
          completedAt: terminal ? new Date() : null,
        });
      }
    } catch (recordError) {
      logger.error(
        { error: recordError, originalError: error, workerId },
        "Failed to persist meal automation notification retry state",
      );
    }

    logger.error(
      { error, workerId },
      "Meal automation notification delivery failed",
    );
  } finally {
    await stopLeaseRenewal?.();
  }
};

export const startMealRequestAutomationNotificationWorker = (): void => {
  if (workerTask) return;

  workerTask = cron.schedule(
    "*/2 * * * * *",
    async () => {
      if (activeCycle) return;
      activeCycle = processNextNotification().finally(() => {
        activeCycle = null;
      });
      await activeCycle;
    },
    {
      name: "meal-request-automation-notification-worker",
      noOverlap: true,
    },
  );
};

export const stopMealRequestAutomationNotificationWorker =
  async (): Promise<void> => {
    workerTask?.stop();
    workerTask = null;

    if (activeCycle) await activeCycle;
  };
