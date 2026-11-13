import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import { appTime } from "@/configs/time.js";
import { getAppDate } from "@/utils/date.util.js";
import { Transaction, UniqueConstraintError } from "sequelize";
import { mealRequestRepository } from "./mealRequest.repository.js";
import { MealRequestGenerationJobStatus } from "./mealRequestGenerationJob.interface.js";
import {
  buildAutoMealRequestBatch,
  filterExistingAutoMealRequests,
  getGenerationRetryDelayMs,
  isMealRequestUniqueConflict,
} from "./mealRequestGenerationJob.logic.js";
import { MealRequestGenerationJob } from "./mealRequestGenerationJob.model.js";
import { mealRequestGenerationJobRepository } from "./mealRequestGenerationJob.repository.js";
import { mealRequestGenerationOutboxRepository } from "./mealRequestGenerationOutbox.repository.js";

interface ProcessedGenerationBatch {
  tenantId: number;
  mealSessionId: number;
  targetDate: string;
  createdCount: number;
}

class MealRequestGenerationJobService {
  async enqueueForDate(date: Date): Promise<number> {
    const targetDate = appTime(date).format("YYYY-MM-DD");
    return mealRequestGenerationJobRepository.enqueueForDate(targetDate);
  }

  async processOneBatch(workerId: string): Promise<boolean> {
    let claimedJobId: number | null = null;

    try {
      const result = await sequelize.transaction(async (transaction) => {
        const now = new Date();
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
            attempts: 0,
          },
          { transaction },
        );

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
        let createdRequests: typeof requestsToCreate = [];
        let existingCount = initialFilter.existingCount;

        for (let attempt = 0; requestsToCreate.length > 0; attempt++) {
          try {
            await mealRequestRepository.bulkCreate(requestsToCreate, {
              transaction,
              validate: true,
            });
            createdRequests = requestsToCreate;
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
          await mealRequestGenerationOutboxRepository.bulkCreate(
            createdRequests.map((request) => ({
              eventKey: `meal-request-created:${request.tenantId}:${request.mealSessionId}:${request.calendarDate}:${request.userId}`,
              generationJobId: job.id,
              tenantId: request.tenantId,
              mealSessionId: request.mealSessionId,
              userId: request.userId,
              targetDate: request.calendarDate,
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
        const totalEligiblePreferences = isComplete
          ? Math.max(job.totalEligiblePreferences, processedCount)
          : job.totalEligiblePreferences;
        const unprocessedSkippedCount = isComplete
          ? Math.max(totalEligiblePreferences - processedCount, 0)
          : 0;
        const completedAt = isComplete ? new Date() : null;
        const lastPreference = preferences[preferences.length - 1];

        await job.update(
          {
            totalEligiblePreferences,
            processedCount: processedCount + unprocessedSkippedCount,
            createdCount: job.createdCount + createdRequests.length,
            existingCount: job.existingCount + existingCount,
            skippedCount:
              job.skippedCount +
              batch.duplicatePreferenceCount +
              unprocessedSkippedCount,
            failedCount:
              job.failedCount + batch.invalidPreferenceCount,
            lastPreferenceId: lastPreference?.id ?? job.lastPreferenceId,
            status: isComplete
              ? MealRequestGenerationJobStatus.COMPLETED
              : MealRequestGenerationJobStatus.PROCESSING,
            lockedBy: isComplete ? null : workerId,
            lockedAt: isComplete ? null : now,
            leaseExpiresAt: isComplete ? null : leaseExpiresAt,
            lastHeartbeatAt: new Date(),
            completedAt,
            availableAt: now,
            lastError: null,
          },
          { transaction },
        );

        return {
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          targetDate: job.targetDate,
          createdCount: createdRequests.length,
        } satisfies ProcessedGenerationBatch;
      });

      if (!result) return false;

      if (result.createdCount > 0) {
        try {
          socketService.emitToMealSession(
            result.tenantId,
            result.mealSessionId,
            SocketEvent.DATA_UPDATED,
            {
              resource: RealtimeResource.MEAL_PLANNING,
              action: RealtimeAction.UPDATED,
              tenantId: result.tenantId,
              mealSessionId: result.mealSessionId,
              date: result.targetDate,
            },
          );
        } catch (error) {
          logger.error(
            {
              error,
              tenantId: result.tenantId,
              mealSessionId: result.mealSessionId,
              date: result.targetDate,
            },
            "Meal request generation realtime invalidation failed",
          );
        }
      }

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
        error instanceof Error ? error.message.slice(0, 4_000) : "Unknown error";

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
}

export const mealRequestGenerationJobService =
  new MealRequestGenerationJobService();
