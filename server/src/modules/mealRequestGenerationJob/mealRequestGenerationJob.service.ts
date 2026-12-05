import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import { appTime } from "@/configs/time.js";
import { getAppDate } from "@/utils/date.util.js";
import { Transaction, UniqueConstraintError } from "sequelize";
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
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";
import { ApiError } from "@/utils/index.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";

interface ProcessedGenerationBatch {
  tenantId: number;
  mealSessionId: number;
  targetDate: string;
  createdCount: number;
  approvedCount: number;
  completed: boolean;
}

class MealRequestGenerationJobService {
  async enqueueForDate(targetDate: string): Promise<number> {
    return mealRequestGenerationJobRepository.enqueueForDate(targetDate);
  }

  async processOneBatch(workerId: string): Promise<boolean> {
    // বর্তমানে কোন Job Worker claim করেছে, তার ID সংরক্ষণ করা হচ্ছে।
    // কোনো error হলে এই ID ব্যবহার করে Job-এর retry state update করা হবে।
    let claimedJobId: number | null = null;

    try {
      // প্রতিটি batch একটি database transaction-এর মধ্যে execute হবে।
      // ফলে মাঝখানে error হলে request, notification এবং job progress
      // সব পরিবর্তন একসঙ্গে rollback হবে।
      const result = await sequelize.transaction(async (transaction) => {
        // Application timezone অনুযায়ী বর্তমান সময় নেওয়া হচ্ছে।
        const now = appTime().toDate();
        // Worker-এর জন্য একটি runnable generation job খুঁজে বের করা হচ্ছে।
        // Row lock ব্যবহার করায় একই Job একাধিক Worker একসঙ্গে claim করতে পারবে না।
        const job =
          await mealRequestGenerationJobRepository.findRunnableForUpdate(
            workerId,
            now,
            transaction,
          );

        // কোনো runnable Job না থাকলে এই Worker-এর করার মতো কাজ নেই।
        if (!job) return null;

        // Claim করা Job-এর ID সংরক্ষণ করা হচ্ছে।
        claimedJobId = job.id;

        // Worker-এর জন্য Lease expiration time নির্ধারণ করা হচ্ছে।
        // নির্দিষ্ট সময়ের মধ্যে Worker কাজ শেষ না করলে অন্য Worker
        // পরবর্তীতে expired Job পুনরায় process করতে পারবে।
        const leaseExpiresAt = new Date(
          now.getTime() + env.MEAL_REQUEST_GENERATION_LEASE_SECONDS * 1_000,
        );

        // Job-টিকে PROCESSING অবস্থায় নেওয়া হচ্ছে এবং Worker ownership
        // ও heartbeat information database-এ সংরক্ষণ করা হচ্ছে।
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

        const totalEligiblePreferences =
          job.totalEligiblePreferences ||
          (await mealRequestGenerationJobRepository.countEligiblePreferences({
            tenantId: job.tenantId,
            mealSessionId: job.mealSessionId,
            transaction,
          }));

        // সর্বশেষ processed preference ID-এর পরের eligible preferences
        // নির্দিষ্ট batch size অনুযায়ী database থেকে আনা হচ্ছে।
        // এতে একসঙ্গে সব member memory-তে load করতে হচ্ছে না।
        const preferences =
          await mealRequestGenerationJobRepository.findEligiblePreferences({
            tenantId: job.tenantId,
            mealSessionId: job.mealSessionId,
            afterId: job.lastPreferenceId,
            limit: env.MEAL_REQUEST_GENERATION_BATCH_SIZE,
            transaction,
          });

        // Job-এর target date application timezone অনুযায়ী প্রস্তুত করা হচ্ছে।
        const date = getAppDate(job.targetDate);

        // Member-দের Meal Preference বিশ্লেষণ করে automatic Meal Request
        // তৈরি করার জন্য প্রয়োজনীয় request batch তৈরি করা হচ্ছে।
        // Preference ON থাকা meal-গুলোর request এখানে তৈরি হবে।
        const batch = buildAutoMealRequestBatch({
          preferences,
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          date,
          calendarDate: job.targetDate,
        });

        // একই member, tenant, meal session এবং target date-এর জন্য
        // আগে থেকেই Meal Request আছে কি না database-এ খোঁজা হচ্ছে।
        // এতে duplicate request তৈরি হওয়া প্রতিরোধ করা যায়।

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

        // আগে থেকেই থাকা request বাদ দিয়ে শুধু নতুন request-গুলো
        // তৈরি করার জন্য আলাদা করা হচ্ছে।
        const initialFilter = filterExistingAutoMealRequests(
          batch.requests,
          initialExistingIds,
        );
        let requestsToCreate = initialFilter.requests;
        let createdRequests: MealRequest[] = [];
        let existingCount = initialFilter.existingCount;

        // নতুন request থাকলে database-এ bulk insert করা হচ্ছে।
        // Unique constraint conflict হলে existing request পুনরায় যাচাই করে
        // duplicate বাদ দিয়ে অবশিষ্ট request তৈরির চেষ্টা করা হবে।
        for (let attempt = 0; requestsToCreate.length > 0; attempt++) {
          try {
            // একাধিক Meal Request একটি bulk operation-এর মাধ্যমে তৈরি করা হচ্ছে।
            createdRequests = await mealRequestRepository.bulkCreate(
              requestsToCreate,
              {
                transaction,
                validate: true,
              },
            );
            // সফলভাবে তৈরি হলে retry loop বন্ধ করা হচ্ছে।
            break;
          } catch (error) {
            // শুধু Meal Request-এর নির্দিষ্ট unique constraint conflict
            // হলে duplicate recovery logic execute করা হবে।
            if (
              !(error instanceof UniqueConstraintError) ||
              !isMealRequestUniqueConflict(error)
            ) {
              throw error;
            }

            // অন্য Worker বা concurrent request ইতিমধ্যে একই request
            // তৈরি করেছে কি না, তা আবার database থেকে যাচাই করা হচ্ছে।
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

            // Conflict হওয়ার পরও কোনো existing request পাওয়া না গেলে
            // অথবা retry limit শেষ হয়ে গেলে error propagate করা হচ্ছে।
            if (racedExistingIds.size === 0 || attempt >= 2) throw error;

            // Concurrent Worker-এর তৈরি করা request বাদ দিয়ে
            // শুধু অবশিষ্ট নতুন request আবার তৈরি করার জন্য নেওয়া হচ্ছে।
            const racedFilter = filterExistingAutoMealRequests(
              requestsToCreate,
              racedExistingIds,
            );
            existingCount += racedFilter.existingCount;
            requestsToCreate = racedFilter.requests;
          }
        }

        // নতুন Meal Request তৈরি হলেই সংশ্লিষ্ট notification এবং
        // realtime event-এর জন্য outbox record তৈরি করা হচ্ছে।
        if (createdRequests.length > 0) {
          // System-generated request-এর notification event-এ actor হিসেবে
          // ব্যবহার করার জন্য tenant-এর একজন active admin খোঁজা হচ্ছে।
          const activeAdmin = await membershipRepository.findAnyActiveAdmin(
            job.tenantId,
            transaction,
          );

          if (!activeAdmin) {
            throw new Error(
              `No active admin found for tenant ${job.tenantId}.`,
            );
          }

          // প্রতিটি newly created request-এর জন্য REQUEST_CREATED
          // notification event enqueue করা হচ্ছে।
          // এই event notification worker পরবর্তীতে process করবে।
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

          // Planning এবং অন্যান্য realtime consumer-কে update করার জন্য
          // generation outbox-এ event তৈরি করা হচ্ছে।
          // Realtime relay worker পরবর্তীতে এই event process করবে।
          await mealRequestGenerationOutboxRepository.bulkCreate(
            createdRequests.map((request) => ({
              // একই request-এর জন্য duplicate event প্রতিরোধে unique event key।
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

        // এই batch-এ কতগুলো preference process করা হয়েছে,
        // তা আগের processed count-এর সঙ্গে যোগ করা হচ্ছে।
        const processedCount = job.processedCount + preferences.length;

        // Batch-এর চেয়ে কম preference পাওয়া গেলে বোঝা যাচ্ছে
        // আর কোনো eligible preference অবশিষ্ট নেই।
        const isComplete =
          preferences.length < env.MEAL_REQUEST_GENERATION_BATCH_SIZE;

        // Job complete হলে আগে গণনা করা কিন্তু এখনো process না হওয়া
        // preference-এর count skipped হিসেবে হিসাব করা হচ্ছে।
        const unprocessedSkippedCount = isComplete
          ? Math.max(totalEligiblePreferences - processedCount, 0)
          : 0;

        // সর্বশেষ process করা preference-এর ID নেওয়া হচ্ছে।
        // পরবর্তী batch এখান থেকেই শুরু হবে।
        const lastPreference = preferences[preferences.length - 1];

        // Job-এর progress, counters, cursor এবং final status update করা হচ্ছে।
        await job.update(
          {
            totalEligiblePreferences,
            processedCount: processedCount + unprocessedSkippedCount,
            createdCount: job.createdCount + createdRequests.length,
            stage: MealRequestGenerationJobStage.GENERATING,
            existingCount: job.existingCount + existingCount,
            skippedCount:
              job.skippedCount +
              batch.duplicatePreferenceCount +
              unprocessedSkippedCount,
            failedCount: job.failedCount + batch.invalidPreferenceCount,
            lastPreferenceId: lastPreference?.id ?? job.lastPreferenceId,
            status: isComplete
              ? MealRequestGenerationJobStatus.COMPLETED
              : MealRequestGenerationJobStatus.PROCESSING,
            lockedBy: isComplete ? null : workerId,
            lockedAt: isComplete ? null : now,
            leaseExpiresAt: isComplete ? null : leaseExpiresAt,
            lastHeartbeatAt: now,
            completedAt: isComplete ? now : null,
            availableAt: now,
            lastError: null,
            attempts: 0,
          },
          { transaction },
        );

        // Worker-এর logging এবং monitoring-এর জন্য batch result ফেরত দেওয়া হচ্ছে।
        // এখানে approvedCount সবসময় 0, কারণ এই worker শুধু request generate করে।
        return {
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          targetDate: job.targetDate,
          createdCount: createdRequests.length,
          approvedCount: 0,
          completed: isComplete,
        } satisfies ProcessedGenerationBatch;
      });

      // কোনো runnable Job না পাওয়া গেলে false return করা হচ্ছে।
      if (!result) return false;

      // Transaction সফলভাবে commit হওয়ার পর batch-এর summary log করা হচ্ছে।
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

      // একটি batch সফলভাবে process হয়েছে বোঝাতে true return করা হচ্ছে।
      return true;
    } catch (error) {
      // Batch processing-এ error হলে claimed Job-এর retry state
      // transaction-এর বাইরে persist করার চেষ্টা করা হচ্ছে।
      if (claimedJobId !== null) {
        try {
          await this.recordBatchFailure(claimedJobId, workerId, error);
        } catch (recordError) {
          // Retry state save করতেও error হলে সেটি আলাদাভাবে log করা হচ্ছে।
          logger.error(
            { error: recordError, jobId: claimedJobId },
            "Failed to persist meal request generation retry state",
          );
        }
      }
      // Original error caller/worker-এর কাছে পাঠানো হচ্ছে।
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
