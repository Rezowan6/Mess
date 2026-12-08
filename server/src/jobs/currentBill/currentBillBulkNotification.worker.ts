import { Op } from "sequelize";
import cron from "node-cron";

import sequelize from "@/configs/db.js";
import { CurrentBillBulkOutbox } from "@/modules/currentBill/currentBillBulkOutbox.model.js";
import { Notification as NotificationType } from "@/modules/notification/notification.interface.js";
import { notificationOutboxRepository } from "@/modules/notification/notificationOutbox.repository.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { logger } from "@/utils/logger.js";

const LOCK_TIMEOUT_MS = 60_000;
const MAX_ATTEMPTS = 10;

type ClaimedCurrentBillEvent = {
  id: number;
  status: "pending" | "notification_created";
  attempts: number;
};

let task: ReturnType<typeof cron.schedule> | null = null;
let cycle: Promise<void> | null = null;

const claimNextEvent = async (): Promise<ClaimedCurrentBillEvent | null> =>
  sequelize.transaction(async (transaction) => {
    const now = new Date();
    const staleLock = new Date(now.getTime() - LOCK_TIMEOUT_MS);
    const outbox = await CurrentBillBulkOutbox.findOne({
      where: {
        status: { [Op.in]: ["pending", "notification_created"] },
        [Op.or]: [{ lockedAt: null }, { lockedAt: { [Op.lt]: staleLock } }],
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
      skipLocked: true,
    });

    if (!outbox) return null;
    if (
      outbox.status !== "pending" &&
      outbox.status !== "notification_created"
    ) {
      return null;
    }
    if (outbox.attempts >= MAX_ATTEMPTS) {
      await outbox.update(
        {
          status: "failed",
          lockedAt: null,
          lastError: "Maximum notification transfer attempts exceeded.",
        },
        { transaction },
      );
      return null;
    }

    const attempts = outbox.attempts + 1;
    await outbox.update(
      { lockedAt: now, attempts, lastError: null },
      { transaction },
    );
    return { id: outbox.id, status: outbox.status, attempts };
  });

const transferEvent = async (claim: ClaimedCurrentBillEvent): Promise<void> => {
  await sequelize.transaction(async (transaction) => {
    const outbox = await CurrentBillBulkOutbox.findOne({
      where: {
        id: claim.id,
        status: claim.status,
        attempts: claim.attempts,
        lockedAt: { [Op.ne]: null },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!outbox) return;
    if (
      outbox.status === "notification_created" &&
      outbox.notificationId === null
    ) {
      throw new Error(
        `Current bill outbox event ${outbox.id} is missing its notification ID.`,
      );
    }

    await notificationOutboxRepository.enqueueUser({
      eventKey: outbox.eventKey,
      tenantId: outbox.tenantId,
      userId: outbox.userId,
      createdBy: outbox.createdBy,
      mealSessionId: null,
      title: "Current-bill Added",
      message: `Your current bill of ৳ ${Number(outbox.amount).toFixed(2)} for ${outbox.month}/${outbox.year} has been added to your account.`,
      notificationType: NotificationType.CURRENT_BILL_ADDED,
      dataUpdatedResource: RealtimeResource.CURRENT_BILL,
      dataUpdatedAction: RealtimeAction.CREATED,
      existingNotificationId:
        outbox.status === "notification_created" ? outbox.notificationId : null,
      transaction,
    });

    await outbox.update(
      {
        status: "completed",
        completedAt: new Date(),
        lockedAt: null,
        lastError: null,
      },
      { transaction },
    );
  });
};

const recordTransferFailure = async (
  claim: ClaimedCurrentBillEvent,
  error: unknown,
): Promise<void> => {
  const message =
    error instanceof Error ? error.message.slice(0, 4_000) : "Unknown error";
  const terminal = claim.attempts >= MAX_ATTEMPTS;
  await CurrentBillBulkOutbox.update(
    {
      status: terminal ? "failed" : claim.status,
      lockedAt: null,
      lastError: message,
    },
    {
      where: {
        id: claim.id,
        status: claim.status,
        attempts: claim.attempts,
        lockedAt: { [Op.ne]: null },
      },
    },
  );
};

const processNextOutboxEvent = async (): Promise<void> => {
  let claim: ClaimedCurrentBillEvent | null = null;
  try {
    claim = await claimNextEvent();
    if (!claim) return;
    await transferEvent(claim);
  } catch (error) {
    if (claim) {
      try {
        await recordTransferFailure(claim, error);
      } catch (recordError) {
        logger.error(
          { error: recordError, originalError: error, outboxId: claim.id },
          "Failed to record current bill notification transfer failure",
        );
      }
    }
    logger.error(
      { error, outboxId: claim?.id },
      "Current bill notification transfer failed",
    );
  }
};

export const startCurrentBillBulkNotificationWorker = (): void => {
  if (task) return;
  task = cron.schedule(
    "*/3 * * * * *",
    async () => {
      if (cycle) return;
      const currentCycle = processNextOutboxEvent().finally(() => {
        cycle = null;
      });
      cycle = currentCycle;
      await currentCycle;
    },
    {
      name: "current-bill-bulk-notification-worker",
      noOverlap: true,
    },
  );
};

export const stopCurrentBillBulkNotificationWorker =
  async (): Promise<void> => {
    const currentTask = task;
    task = null;
    currentTask?.stop();
    if (cycle) await cycle;
  };
