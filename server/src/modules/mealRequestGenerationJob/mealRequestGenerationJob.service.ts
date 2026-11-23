import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import { appTime } from "@/configs/time.js";
import { getAppDate } from "@/utils/date.util.js";
import { Transaction, UniqueConstraintError } from "sequelize";
import { mealEntryGenerator } from "@/modules/mealEntry/mealEntry.generator.js";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";
import {
  MealRequestGenerationJobStage,
  MealRequestGenerationJobStatus,
} from "./mealRequestGenerationJob.interface.js";
import {
  buildAutoMealRequestBatch,
  filterExistingAutoMealRequests,
  getGenerationRetryDelayMs,
  isMealRequestUniqueConflict,
} from "./mealRequestGenerationJob.logic.js";
import { MealRequestGenerationJob } from "./mealRequestGenerationJob.model.js";
import { mealRequestGenerationJobRepository } from "./mealRequestGenerationJob.repository.js";
import { mealRequestGenerationOutboxRepository } from "./mealRequestGenerationOutbox.repository.js";
import { MealRequest } from "../mealRequest/mealRequest.model.js";
import { mealRequestNotificationOutboxRepository } from "../mealRequestNotification/mealRequestNotificationOutbox.repository.js";
import { buildMealRequestNotificationEvent } from "../mealRequestNotification/mealRequestNotification.logic.js";
import { MealRequestNotificationEventType } from "../mealRequestNotification/mealRequestNotification.constants.js";
import { MealRequestAutomationOutbox } from "../mealRequest/mealRequestAutomationOutbox.model.js";
import { getMealAutomationRunAtForTargetDate } from "@/jobs/mealRequest/mealRequest.time.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { ApiError } from "../invite/index.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";

interface ProcessedGenerationBatch {
  tenantId: number;
  mealSessionId: number;
  targetDate: string;
  createdCount: number;
  approvedCount: number;
  completed: boolean;
}

class MealRequestGenerationJobService {
  async enqueueForDate(targetDate: Date): Promise<number> {
    return mealRequestGenerationJobRepository.enqueueForDate(targetDate);
  }

  async processOneBatch(workerId: string): Promise<boolean> {
    let claimedJobId: number | null = null;

    try {
      const result = await sequelize.transaction(async (transaction) => {
        const now = getAppDate();
        const job =
          await mealRequestGenerationJobRepository.findRunnableForUpdate(
            workerId,
            now,
            transaction,
          );

        if (!job) return null;

        claimedJobId = job.id;
        const leaseExpiresAt = new Date(
          now.getTime() + env.MEAL_REQUEST_GENERATION_LEASE_SECONDS * 1_000,
        );

        await job.update(
          {
            status: MealRequestGenerationJobStatus.PROCESSING,
            lockedBy: workerId,
            lockedAt: now,
            leaseExpiresAt,
            lastHeartbeatAt: now,
            lastError: null,
          },
          { transaction },
        );

        if (job.stage === MealRequestGenerationJobStage.APPROVING) {
          // The scheduler creates tomorrow's requests after today's Maghrib.
          const approvalRunAt = getMealAutomationRunAtForTargetDate(
            job.targetDate,
          );

          if (appTime(now).isBefore(appTime(approvalRunAt))) {
            await job.update(
              {
                status: MealRequestGenerationJobStatus.PENDING,

                // Keep retries aligned with the scheduler's run for this meal date.
                availableAt: approvalRunAt,

                lockedBy: null,
                lockedAt: null,
                leaseExpiresAt: null,

                lastHeartbeatAt: now,
              },
              { transaction },
            );

            return null;
          }

          // Existing approval logic continues below.

          const date = getAppDate(job.targetDate);
          const pendingRequests = await mealRequestRepository.findPendingByDate(
            {
              tenantId: job.tenantId,
              mealSessionId: job.mealSessionId,
              date,
              transaction,
              lock: true,
              limit: env.MEAL_REQUEST_APPROVAL_BATCH_SIZE,
            },
          );

          if (pendingRequests.length === 0) {
            await job.update(
              {
                status: MealRequestGenerationJobStatus.COMPLETED,
                lockedBy: null,
                lockedAt: null,
                leaseExpiresAt: null,
                lastHeartbeatAt: now,
                completedAt: now,
                attempts: 0,
              },
              { transaction },
            );

            return {
              tenantId: job.tenantId,
              mealSessionId: job.mealSessionId,
              targetDate: job.targetDate,
              createdCount: 0,
              approvedCount: 0,
              completed: true,
            } satisfies ProcessedGenerationBatch;
          }

          await mealEntryGenerator.bulkCreateFromMealRequests(
            pendingRequests,
            transaction,
            { batchSize: env.MEAL_REQUEST_APPROVAL_BATCH_SIZE },
          );
          const approvedAt = new Date();
          const [approvedCount] =
            await mealRequestRepository.approvePendingRequestsByIds(
              {
                tenantId: job.tenantId,
                mealSessionId: job.mealSessionId,
                requestIds: pendingRequests.map((request) => request.id),
                managerId: null,
                approvedAt,
              },
              transaction,
            );

          if (approvedCount !== pendingRequests.length) {
            throw new Error(
              "Pending meal requests changed before automatic approval.",
            );
          }
          const activeAdmin = await membershipRepository.findAnyActiveAdmin(
            job.tenantId,
            transaction,
          );

          if (!activeAdmin) {
            throw new Error(
              `No active admin found for tenant ${job.tenantId}.`,
            );
          }

          await mealRequestNotificationOutboxRepository.enqueue(
            pendingRequests.map((request) =>
              buildMealRequestNotificationEvent({
                eventType: MealRequestNotificationEventType.REQUEST_APPROVED,
                mealRequestId: request.id,
                tenantId: request.tenantId,
                mealSessionId: request.mealSessionId,
                userId: request.userId,
                targetDate: appTime(request.date).format("YYYY-MM-DD"),
                actorId: activeAdmin.userId,
                actorType: "system",
              }),
            ),
            transaction,
          );
          await MealRequestAutomationOutbox.bulkCreate(
            pendingRequests.map((request) => ({
              eventKey: `meal-request-approved:${request.id}`,
              generationJobId: job.id,
              mealRequestId: request.id,
              tenantId: request.tenantId,
              mealSessionId: request.mealSessionId,
              userId: request.userId,
              targetDate: appTime(request.date).format("YYYY-MM-DD"),
              status: "pending" as const,
              attempts: 0,
              availableAt: now,
              lockedBy: null,
              lockedAt: null,
              leaseExpiresAt: null,
              notificationId: null,
              lastError: null,
              completedAt: null,
              createdAt: now,
              updatedAt: now,
            })),
            {
              transaction,
              validate: true,
              ignoreDuplicates: true,
            },
          );

          const completed =
            pendingRequests.length < env.MEAL_REQUEST_APPROVAL_BATCH_SIZE;
          await job.update(
            {
              status: completed
                ? MealRequestGenerationJobStatus.COMPLETED
                : MealRequestGenerationJobStatus.PROCESSING,
              approvedCount: job.approvedCount + approvedCount,
              lockedBy: completed ? null : workerId,
              lockedAt: completed ? null : now,
              leaseExpiresAt: completed ? null : leaseExpiresAt,
              lastHeartbeatAt: now,
              completedAt: completed ? now : null,
              attempts: 0,
            },
            { transaction },
          );

          return {
            tenantId: job.tenantId,
            mealSessionId: job.mealSessionId,
            targetDate: job.targetDate,
            createdCount: 0,
            approvedCount,
            completed,
          } satisfies ProcessedGenerationBatch;
        }

        const preferences =
          await mealRequestGenerationJobRepository.findEligiblePreferences({
            tenantId: job.tenantId,
            mealSessionId: job.mealSessionId,
            afterId: job.lastPreferenceId,
            limit: env.MEAL_REQUEST_GENERATION_BATCH_SIZE,
            transaction,
          });

        const date = getAppDate(job.targetDate);
        const batch = buildAutoMealRequestBatch({
          preferences,
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          date,
          calendarDate: job.targetDate,
        });

        const initialExistingIds =
          await mealRequestGenerationJobRepository.findExistingRequests({
            tenantId: job.tenantId,
            mealSessionId: job.mealSessionId,
            userIds: batch.requests.map((request) => request.userId),
            calendarDate: job.targetDate,
            dateStart: appTime(date).startOf("day").toDate(),
            dateEnd: appTime(date).endOf("day").toDate(),
            transaction,
          });

        const initialFilter = filterExistingAutoMealRequests(
          batch.requests,
          initialExistingIds,
        );
        let requestsToCreate = initialFilter.requests;
        let createdRequests: MealRequest[] = [];
        let existingCount = initialFilter.existingCount;

        for (let attempt = 0; requestsToCreate.length > 0; attempt++) {
          try {
            createdRequests = await mealRequestRepository.bulkCreate(
              requestsToCreate,
              {
                transaction,
                validate: true,
              },
            );
            break;
          } catch (error) {
            if (
              !(error instanceof UniqueConstraintError) ||
              !isMealRequestUniqueConflict(error)
            ) {
              throw error;
            }

            const racedExistingIds =
              await mealRequestGenerationJobRepository.findExistingRequests({
                tenantId: job.tenantId,
                mealSessionId: job.mealSessionId,
                userIds: requestsToCreate.map((request) => request.userId),
                calendarDate: job.targetDate,
                dateStart: appTime(date).startOf("day").toDate(),
                dateEnd: appTime(date).endOf("day").toDate(),
                transaction,
              });

            if (racedExistingIds.size === 0 || attempt >= 2) throw error;

            const racedFilter = filterExistingAutoMealRequests(
              requestsToCreate,
              racedExistingIds,
            );
            existingCount += racedFilter.existingCount;
            requestsToCreate = racedFilter.requests;
          }
        }

        if (createdRequests.length > 0) {
          const activeAdmin = await membershipRepository.findAnyActiveAdmin(
            job.tenantId,
            transaction,
          );

          if (!activeAdmin) {
            throw new Error(
              `No active admin found for tenant ${job.tenantId}.`,
            );
          }
          await mealRequestNotificationOutboxRepository.enqueue(
            createdRequests.map((request) =>
              buildMealRequestNotificationEvent({
                eventType: MealRequestNotificationEventType.REQUEST_CREATED,
                mealRequestId: request.id,
                tenantId: request.tenantId,
                mealSessionId: request.mealSessionId,
                userId: request.userId,
                targetDate: appTime(request.date).format("YYYY-MM-DD"),
                actorId: activeAdmin.userId,
                actorType: "system",
              }),
            ),
            transaction,
          );

          await mealRequestGenerationOutboxRepository.bulkCreate(
            createdRequests.map((request) => ({
              eventKey: `meal-request-created:${request.tenantId}:${request.mealSessionId}:${appTime(
                request.date,
              ).format("YYYY-MM-DD")}:${request.userId}`,
              generationJobId: job.id,
              tenantId: request.tenantId,
              mealSessionId: request.mealSessionId,
              userId: request.userId,
              targetDate: appTime(request.date).format("YYYY-MM-DD"),
              status: "pending" as const,
              attempts: 0,
              lockedAt: null,
              lastError: null,
              completedAt: null,
            })),
            {
              transaction,
              validate: true,
              ignoreDuplicates: true,
            },
          );
        }

        const processedCount = job.processedCount + preferences.length;
        const isComplete =
          preferences.length < env.MEAL_REQUEST_GENERATION_BATCH_SIZE;
        const totalEligiblePreferences = Math.max(
          job.totalEligiblePreferences,
          processedCount,
        );
        const unprocessedSkippedCount = isComplete
          ? Math.max(totalEligiblePreferences - processedCount, 0)
          : 0;
        const lastPreference = preferences[preferences.length - 1];

        await job.update(
          {
            totalEligiblePreferences,
            processedCount: processedCount + unprocessedSkippedCount,
            createdCount: job.createdCount + createdRequests.length,
            stage: isComplete
              ? MealRequestGenerationJobStage.APPROVING
              : MealRequestGenerationJobStage.GENERATING,
            existingCount: job.existingCount + existingCount,
            skippedCount:
              job.skippedCount +
              batch.duplicatePreferenceCount +
              unprocessedSkippedCount,
            failedCount: job.failedCount + batch.invalidPreferenceCount,
            lastPreferenceId: lastPreference?.id ?? job.lastPreferenceId,
            status: MealRequestGenerationJobStatus.PROCESSING,
            lockedBy: workerId,
            lockedAt: now,
            leaseExpiresAt,
            lastHeartbeatAt: now,
            completedAt: null,
            availableAt: now,
            lastError: null,
            attempts: 0,
          },
          { transaction },
        );

        return {
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          targetDate: job.targetDate,
          createdCount: createdRequests.length,
          approvedCount: 0,
          completed: false,
        } satisfies ProcessedGenerationBatch;
      });

      if (!result) return false;

      logger.info(
        {
          jobId: claimedJobId,
          tenantId: result.tenantId,
          mealSessionId: result.mealSessionId,
          targetDate: result.targetDate,
          createdCount: result.createdCount,
          approvedCount: result.approvedCount,
          completed: result.completed,
        },
        "Meal automation batch committed",
      );

      return true;
    } catch (error) {
      if (claimedJobId !== null) {
        try {
          await this.recordBatchFailure(claimedJobId, workerId, error);
        } catch (recordError) {
          logger.error(
            { error: recordError, jobId: claimedJobId },
            "Failed to persist meal request generation retry state",
          );
        }
      }

      throw error;
    }
  }

  private async recordBatchFailure(
    jobId: number,
    workerId: string,
    error: unknown,
  ): Promise<void> {
    const now = new Date();

    await sequelize.transaction(async (transaction: Transaction) => {
      const job = await MealRequestGenerationJob.findByPk(jobId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (
        !job ||
        job.status === MealRequestGenerationJobStatus.COMPLETED ||
        job.status === MealRequestGenerationJobStatus.FAILED
      ) {
        return;
      }

      if (
        job.status === MealRequestGenerationJobStatus.PROCESSING &&
        job.lockedBy !== workerId &&
        job.leaseExpiresAt &&
        job.leaseExpiresAt > now
      ) {
        return;
      }

      const attempts = job.attempts + 1;
      const isTerminal = attempts >= env.MEAL_REQUEST_GENERATION_MAX_ATTEMPTS;
      const errorMessage =
        error instanceof Error
          ? error.message.slice(0, 4_000)
          : "Unknown error";

      await job.update(
        {
          attempts,
          status: isTerminal
            ? MealRequestGenerationJobStatus.FAILED
            : MealRequestGenerationJobStatus.PENDING,
          failedCount: isTerminal
            ? job.failedCount +
              Math.max(job.totalEligiblePreferences - job.processedCount, 0)
            : job.failedCount,
          availableAt: new Date(
            now.getTime() + getGenerationRetryDelayMs(attempts),
          ),
          lockedBy: null,
          lockedAt: null,
          leaseExpiresAt: null,
          lastHeartbeatAt: now,
          lastError: errorMessage,
          completedAt: isTerminal ? now : null,
        },
        { transaction },
      );
    });
  }

  private async getAutomationActorId(
    tenantId: number,
    transaction: Transaction,
  ): Promise<number> {
    const admin = await membershipRepository.findAnyActiveAdmin(
      tenantId,
      transaction,
    );

    if (!admin) {
      throw new Error(
        `No active admin found for tenant ${tenantId}. Meal automation notification cannot be created.`,
      );
    }

    return admin.userId;
  }

  async retryFailedJob({
    jobId,
    tenantId,
    mealSessionId,
  }: {
    jobId: number;
    tenantId: number;
    mealSessionId: number;
  }) {
    return sequelize.transaction(async (transaction) => {
      const job = await MealRequestGenerationJob.findOne({
        where: {
          id: jobId,
          tenantId,
          mealSessionId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!job) {
        throw new ApiError(404, "Generation job not found.");
      }

      if (job.status !== MealRequestGenerationJobStatus.FAILED) {
        throw new ApiError(409, "Only failed generation jobs can be retried.");
      }

      await mealSessionRepository.ensureSessionOpen(
        tenantId,
        mealSessionId,
        transaction,
        { lock: true },
      );

      await job.update(
        {
          status: MealRequestGenerationJobStatus.PENDING,
          attempts: 0,
          availableAt: new Date(),

          lockedBy: null,
          lockedAt: null,
          leaseExpiresAt: null,

          lastHeartbeatAt: null,
          lastError: null,
          completedAt: null,
        },
        { transaction },
      );

      return {
        jobId: job.id,
        targetDate: job.targetDate,
        stage: job.stage,
        status: job.status,
      };
    });
  }
}

export const mealRequestGenerationJobService =
  new MealRequestGenerationJobService();
