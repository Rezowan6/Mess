import sequelize from "@/configs/db.js";
import { MemberStatus } from "@/constans/index.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { Op, UniqueConstraintError } from "sequelize";

import { TenantMembership } from "@/models/index.js";
import { CurrentBill } from "@/modules/currentBill/currentBill.model.js";
import { CurrentBillJob } from "@/modules/currentBill/currentBillJob.model.js";
import { getAppDate } from "@/utils/date.util.js";
import { workerRegistry } from "@/modules/systemMonitoring/workers/systemMonitoringWorkerRegistry.service.js";

const BATCH_SIZE = 100;
const LOCK_TIMEOUT_MS = 2 * 60 * 1000;
const WORKER_NAME = "current-bill-bulk";
let bulkTask: ReturnType<typeof cron.schedule> | null = null;

import type { Transaction } from "sequelize";
import { CurrentBillBulkOutbox } from "@/modules/currentBill/currentBillBulkOutbox.model.js";

interface EnqueueCurrentBillNotificationsInput {
  jobId: number;
  tenantId: number;
  createdBy: number;
  userIds: number[];
  month: number;
  year: number;
  amount: number;
  transaction: Transaction;
}

async function enqueueCurrentBillNotifications({
  jobId,
  tenantId,
  createdBy,
  userIds,
  month,
  year,
  amount,
  transaction,
}: EnqueueCurrentBillNotificationsInput): Promise<void> {
  if (userIds.length === 0) return;

  await CurrentBillBulkOutbox.bulkCreate(
    userIds.map((userId) => ({
      eventKey: `current-bill-bulk:${jobId}:${userId}`,
      tenantId,
      userId,
      createdBy,
      month,
      year,
      amount,
      status: "pending" as const,
      attempts: 0,
      lockedAt: null,
      lastError: null,
      notificationCreatedAt: null,
      completedAt: null,
    })),
    {
      transaction,
      validate: true,
    },
  );
}

export const startCurrentBillBulkWorker = (): void => {
  if (bulkTask) return;
  bulkTask = cron.schedule(
    "*/5 * * * * *",
    async () => {
      let claimedJobId: number | null = null;
      try {
        const job = await sequelize.transaction(async (transaction) => {
          const staleLock = new Date(Date.now() - LOCK_TIMEOUT_MS);

          const nextJob = await CurrentBillJob.findOne({
            where: {
              [Op.or]: [
                { jobStatus: "pending" },
                {
                  jobStatus: "processing",
                  lockedAt: { [Op.lt]: staleLock },
                },
              ],
            },
            order: [["createdAt", "ASC"]],
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          if (!nextJob) return null;

          await nextJob.update(
            {
              jobStatus: "processing",
              lockedAt: getAppDate(),
              attempts: (nextJob.attempts ?? 0) + 1,
              lockedBy: `${WORKER_NAME}:${process.pid}`,
              leaseExpiresAt: new Date(Date.now() + LOCK_TIMEOUT_MS),
              lastHeartbeatAt: new Date(),
              startedAt: nextJob.startedAt ?? new Date(),
            },
            { transaction },
          );

          return nextJob;
        });

        if (!job) return;

        claimedJobId = job.id;

        await sequelize.transaction(async (transaction) => {
          const lockedJob = await CurrentBillJob.findByPk(job.id, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          if (!lockedJob || lockedJob.jobStatus !== "processing") {
            return;
          }

          const start = lockedJob.nextIndex;
          const batchIds = lockedJob.userIds.slice(start, start + BATCH_SIZE);

          if (batchIds.length === 0) {
            await lockedJob.update(
              {
                jobStatus: "completed",
                lockedAt: null,
              },
              { transaction },
            );
            return;
          }

          const memberships = await TenantMembership.findAll({
            where: {
              tenantId: lockedJob.tenantId,
              userId: { [Op.in]: batchIds },
              status: MemberStatus.ACTIVE,
            },
            attributes: ["userId"],
            transaction,
          });

          const activeIds = new Set(
            memberships.map((membership) => membership.userId),
          );

          const existingBills = await CurrentBill.findAll({
            where: {
              tenantId: lockedJob.tenantId,
              userId: { [Op.in]: batchIds },
              month: lockedJob.month,
              year: lockedJob.year,
            },
            attributes: ["userId"],
            transaction,
          });

          const existingIds = new Set(existingBills.map((bill) => bill.userId));

          const createIds = batchIds.filter(
            (id) => activeIds.has(id) && !existingIds.has(id),
          );

          const skippedCount = batchIds.length - createIds.length;

          if (createIds.length > 0) {
            await CurrentBill.bulkCreate(
              createIds.map((userId) => ({
                tenantId: lockedJob.tenantId,
                userId,
                month: lockedJob.month,
                year: lockedJob.year,
                amount: lockedJob.amount,
                paymentMethod: lockedJob.paymentMethod,
                status: lockedJob.billStatus,
                createdBy: lockedJob.createdBy,
              })),
              {
                transaction,
                validate: true,
              },
            );
          }

          const nextIndex = start + batchIds.length;
          const isCompleted = nextIndex >= lockedJob.totalCount;

          await enqueueCurrentBillNotifications({
            jobId: lockedJob.id,
            tenantId: lockedJob.tenantId,
            createdBy: lockedJob.createdBy,
            userIds: createIds,
            month: lockedJob.month,
            year: lockedJob.year,
            amount: lockedJob.amount,
            transaction,
          });

          await lockedJob.update(
            {
              nextIndex,
              createdCount: lockedJob.createdCount + createIds.length,
              skippedCount: lockedJob.skippedCount + skippedCount,
              jobStatus: isCompleted ? "completed" : "processing",
              lockedAt: isCompleted ? null : new Date(),

              completedAt: isCompleted ? new Date() : null,
              lockedBy: isCompleted ? null : `${WORKER_NAME}:${process.pid}`,
              leaseExpiresAt: isCompleted
                ? null
                : new Date(Date.now() + LOCK_TIMEOUT_MS),
              lastHeartbeatAt: new Date(),

              lastError: null,
            },
            { transaction },
          );
        });
      } catch (error) {
        logger.error(
          { error },
          "Current bill bulk worker failed to process a batch",
        );

        if (claimedJobId !== null) {
          const message = error instanceof Error ? error.message : "unknown";
          await CurrentBillJob.update(
            { lastError: message.slice(0, 500) },
            { where: { id: claimedJobId, jobStatus: "processing" } },
          ).catch((updateError: unknown) => {
            logger.error(
              { error: updateError },
              "Failed to persist current bill job error",
            );
          });
        }

        // The DB unique constraint remains the final duplicate guard.
        // A conflicting batch is rolled back and retried after its lock expires.
        if (error instanceof UniqueConstraintError) {
          logger.warn(
            "Current bill bulk batch hit a duplicate constraint; it will be retried",
          );
        }
      }
    },
    {
      name: "current-bill-bulk-worker",
      noOverlap: true,
    },
  );
};

export const stopCurrentBillBulkWorker = async (): Promise<void> => {
  bulkTask?.stop();
  bulkTask = null;
  await workerRegistry.markStopped(WORKER_NAME);
};
