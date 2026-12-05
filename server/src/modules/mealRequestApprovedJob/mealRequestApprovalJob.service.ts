import { randomUUID } from "node:crypto";
import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import { appTime } from "@/configs/time.js";

import { ApiError } from "@/utils/ApiError.js";
import { getAppDate } from "@/utils/date.util.js";
import { logger } from "@/utils/logger.js";
import { UniqueConstraintError, QueryTypes } from "sequelize";
import type { Transaction } from "sequelize";
import { mealEntryGenerator } from "../mealEntry/mealEntry.generator.js";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";
import { calculateApprovalJobProgress } from "./mealRequestApprovalJob.progress.js";
import {
  IEnqueueMealRequestApprovalJob,
  IMealRequestApprovalJobProgress,
  MealRequestApprovalJobItemStatus,
  MealRequestApprovalJobStatus,
  MealRequestApprovalScope,
} from "./mealRequestApprovalJob.interface.js";
import {
  IApprovalScopeFilter,
  mealRequestApprovalJobRepository,
} from "./mealRequestApprovalJob.repository.js";
import { MealRequestApprovalJob } from "./mealRequestApprovalJob.model.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { mealRequestNotificationOutboxRepository } from "../mealRequestNotification/mealRequestNotificationOutbox.repository.js";
import { buildMealRequestNotificationEvent } from "../mealRequestNotification/mealRequestNotification.logic.js";
import { MealRequestNotificationEventType } from "../mealRequestNotification/mealRequestNotification.constants.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";

const SAFE_RETRY_ERROR = "Approval batch failed and will be retried.";
const MAX_LAST_ERROR_LENGTH = 500;

interface NormalizedApprovalJobInput {
  tenantId: number;
  mealSessionId: number;
  initiatedBy: number;
  scope: MealRequestApprovalScope;
  fromDate: Date | null;
  toDate: Date;
  idempotencyKey: string;
}

interface ClaimedBatch {
  lockToken: string;
}

class MealRequestApprovalJobService {
  async enqueue(
    input: IEnqueueMealRequestApprovalJob,
  ): Promise<IMealRequestApprovalJobProgress> {
    const normalized = this.normalizeInput(input);

    return sequelize
      .transaction(async (transaction) => {
        await mealSessionRepository.ensureSessionOpen(
          normalized.tenantId,
          normalized.mealSessionId,
          transaction,
          { lock: true },
        );

        if (input.idempotencyKey) {
          const existingByKey =
            await mealRequestApprovalJobRepository.findByIdempotencyKey(
              normalized.tenantId,
              normalized.mealSessionId,
              normalized.idempotencyKey,
              transaction,
            );

          if (existingByKey) {
            if (
              existingByKey.initiatedBy !== normalized.initiatedBy ||
              !this.sameScope(existingByKey, normalized)
            ) {
              throw new ApiError(
                409,
                "This idempotency key was already used for a different approval request.",
              );
            }

            return this.toProgress(existingByKey);
          }
        }

        if (input.idempotencyKey === undefined) {
          const activeDuplicate =
            await mealRequestApprovalJobRepository.findActiveDuplicate(
              normalized,
              transaction,
            );

          if (activeDuplicate) {
            return this.toProgress(activeDuplicate);
          }
        }

        const scopeFilter = this.toScopeFilter(normalized);
        const maxRequestId =
          await mealRequestApprovalJobRepository.getMaxRequestId(
            scopeFilter,
            transaction,
          );

        const job = await mealRequestApprovalJobRepository.createWithOptions(
          {
            tenantId: normalized.tenantId,
            mealSessionId: normalized.mealSessionId,
            initiatedBy: normalized.initiatedBy,
            scope: normalized.scope,
            fromDate: normalized.fromDate,
            toDate: normalized.toDate,
            idempotencyKey: normalized.idempotencyKey,
            status: MealRequestApprovalJobStatus.PENDING,
            totalCount: 0,
            processedCount: 0,
            approvedCount: 0,
            skippedCount: 0,
            failedCount: 0,
            requestCursorId: 0,
            maxRequestId,
            materializationComplete: false,
            retryRequested: false,
            startedAt: null,
            completedAt: null,
            lastHeartbeatAt: null,
            nextRetryAt: null,
            lockedBy: null,
            lockedAt: null,
            leaseExpiresAt: null,
            retryCount: 0,
            lastError: null,
          },
          { transaction },
        );

        return this.toProgress(job);
      })
      .catch(async (error: unknown) => {
        if (!(error instanceof UniqueConstraintError)) throw error;

        const existing =
          await mealRequestApprovalJobRepository.findByIdempotencyKey(
            normalized.tenantId,
            normalized.mealSessionId,
            normalized.idempotencyKey,
          );

        if (
          !existing ||
          existing.initiatedBy !== normalized.initiatedBy ||
          !this.sameScope(existing, normalized)
        ) {
          throw new ApiError(
            409,
            "This idempotency key was already used for a different approval request.",
          );
        }

        return this.toProgress(existing);
      });
  }

  async enqueueForDateRange({
    fromDate,
    toDate,
  }: {
    fromDate: Date;
    toDate: Date;
  }): Promise<number> {
    // Whole days in the application timezone. These are real moments (Date objects), so the
    // database compares them exactly the same way it compares meal_requests.date.
    const rangeStart = appTime(fromDate).startOf("day").toDate();
    const rangeEnd = appTime(toDate).endOf("day").toDate();

    // Part of the idempotency key: one automatic job per tenant, session and day.
    // The format is the same as before, so jobs that already exist are still recognised.
    const dayKey = appTime(fromDate).format("YYYY-MM-DD");

    interface MissingAdminCountRow {
      missing_admin_count: number | string;
    }

    const missingAdminRows = await sequelize.query<MissingAdminCountRow>(
      `
    SELECT COUNT(DISTINCT t.id) AS missing_admin_count
    FROM tenants t
    INNER JOIN meal_sessions s
      ON s.tenant_id = t.id
      AND s.status = 'open'
      AND s.deleted_at IS NULL
    WHERE t.status = 'active'
      AND t.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM tenant_memberships tm
        INNER JOIN users u ON u.id = tm.user_id
        WHERE tm.tenant_id = t.id
          AND tm.role = 'admin'
          AND tm.status = 'active'
          AND tm.deleted_at IS NULL
          AND u.status = 'active'
          AND u.deleted_at IS NULL
      )
  `,
      { type: QueryTypes.SELECT },
    );

    const missingAdminCount = Number(
      missingAdminRows[0]?.missing_admin_count ?? 0,
    );

    // One tenant with a problem must not stop the automation of every other tenant.
    // These tenants are left out of the insert below.
    if (missingAdminCount > 0) {
      logger.warn(
        { missingAdminCount },
        "Meal automation skipped approval jobs for active tenants that have no active admin",
      );
    }

    const [, affectedRows] = await sequelize.query(
      `
      INSERT INTO meal_request_approval_jobs (
        tenant_id,
        meal_session_id,
        initiated_by,
        scope,
        from_date,
        to_date,
        idempotency_key,
        status,
        total_count,
        processed_count,
        approved_count,
        skipped_count,
        failed_count,
        request_cursor_id,
        max_request_id,
        materialization_complete,
        retry_requested,
        started_at,
        completed_at,
        last_heartbeat_at,
        next_retry_at,
        locked_by,
        locked_at,
        lease_expires_at,
        retry_count,
        last_error,
        created_at,
        updated_at
      )
      SELECT
        t.id,
        s.id,
        (
          SELECT tm.user_id
          FROM tenant_memberships tm
          INNER JOIN users u ON u.id = tm.user_id
          WHERE tm.tenant_id = t.id
            AND tm.role = 'admin'
            AND tm.status = 'active'
            AND tm.deleted_at IS NULL
            AND u.status = 'active'
            AND u.deleted_at IS NULL
          ORDER BY tm.id ASC
          LIMIT 1
        ),
        :scope,
        :rangeStart,
        :rangeEnd,
        CONCAT('auto-approval:', t.id, ':', s.id, ':', :dayKey),
        'pending',
        0, 0, 0, 0, 0,
        0,
        -- The newest request of this day that exists right now. Without it the job
        -- thinks there is nothing to read and finishes without approving anything.
        COALESCE((
          SELECT MAX(r.id)
          FROM meal_requests r
          WHERE r.tenant_id = t.id
            AND r.meal_session_id = s.id
            AND r.deleted_at IS NULL
            AND r.date BETWEEN :rangeStart AND :rangeEnd
        ), 0),
        0,
        0,
        NULL, NULL, NULL, NULL, NULL, NULL, NULL,
        0,
        NULL,
        NOW(),
        NOW()
      FROM tenants t
      INNER JOIN meal_sessions s
        ON s.tenant_id = t.id
        AND s.status = 'open'
        AND s.deleted_at IS NULL
      WHERE t.status = 'active'
        AND t.deleted_at IS NULL
        AND EXISTS (
          SELECT 1
          FROM tenant_memberships tm
          INNER JOIN users u ON u.id = tm.user_id
          WHERE tm.tenant_id = t.id
            AND tm.role = 'admin'
            AND tm.status = 'active'
            AND tm.deleted_at IS NULL
            AND u.status = 'active'
            AND u.deleted_at IS NULL
        )
      ON DUPLICATE KEY UPDATE
        updated_at = meal_request_approval_jobs.updated_at
    `,
      {
        replacements: {
          scope: MealRequestApprovalScope.ELIGIBLE,
          rangeStart,
          rangeEnd,
          dayKey,
        },
        type: QueryTypes.INSERT,
      },
    );

    return Number(affectedRows);
  }

  async getProgress({
    jobId,
    tenantId,
    mealSessionId,
  }: {
    jobId: number;
    tenantId: number;
    mealSessionId: number;
  }): Promise<IMealRequestApprovalJobProgress> {
    const job = await mealRequestApprovalJobRepository.findScopedJob({
      id: jobId,
      tenantId,
      mealSessionId,
    });

    if (!job) {
      throw new ApiError(404, "Meal request approval job not found.");
    }

    return this.toProgress(job);
  }

  async retry({
    jobId,
    tenantId,
    mealSessionId,
  }: {
    jobId: number;
    tenantId: number;
    mealSessionId: number;
  }): Promise<IMealRequestApprovalJobProgress> {
    return sequelize.transaction(async (transaction) => {
      const job = await mealRequestApprovalJobRepository.findJobForUpdate(
        jobId,
        transaction,
      );

      if (
        !job ||
        job.tenantId !== tenantId ||
        job.mealSessionId !== mealSessionId
      ) {
        throw new ApiError(404, "Meal request approval job not found.");
      }

      if (job.status !== MealRequestApprovalJobStatus.FAILED) {
        throw new ApiError(409, "Only failed approval jobs can be retried.");
      }

      await mealSessionRepository.ensureSessionOpen(
        tenantId,
        mealSessionId,
        transaction,
        { lock: true },
      );

      await mealRequestApprovalJobRepository.updateJob(
        job.id,
        {
          status: MealRequestApprovalJobStatus.PENDING,
          retryRequested: job.failedCount > 0,
          completedAt: null,
          lastError: null,
          retryCount: 0,
          nextRetryAt: null,
          lockedBy: null,
          lockedAt: null,
          leaseExpiresAt: null,
          errorCategory: null,
          errorCode: null,
          diagnosticRef: null,
        },
        transaction,
      );

      const updated = await mealRequestApprovalJobRepository.findJobForUpdate(
        job.id,
        transaction,
      );

      if (!updated) {
        throw new Error("Approval job disappeared while being retried.");
      }

      return this.toProgress(updated);
    });
  }

  async processOneBatch(workerId: string): Promise<boolean> {
    const jobs = await mealRequestApprovalJobRepository.findRunnableJobs(20);

    for (const candidate of jobs) {
      await this.materializeOneBatch(candidate.id, workerId);

      const batch = await this.claimBatch(candidate.id, workerId);
      if (!batch) continue;

      await this.processClaimedBatch(candidate.id, batch.lockToken);
      return true;
    }

    return false;
  }

  private normalizeInput(
    input: IEnqueueMealRequestApprovalJob,
  ): NormalizedApprovalJobInput {
    let fromDate: Date | null = null;
    let toDate: Date;

    if (input.scope === MealRequestApprovalScope.TODAY) {
      fromDate = getAppDate();
      toDate = appTime(fromDate).endOf("day").toDate();
    } else if (input.scope === MealRequestApprovalScope.ELIGIBLE) {
      toDate = appTime(getAppDate()).endOf("day").toDate();
    } else {
      if (
        !(input.fromDate instanceof Date) ||
        Number.isNaN(input.fromDate.getTime()) ||
        !(input.toDate instanceof Date) ||
        Number.isNaN(input.toDate.getTime())
      ) {
        throw new ApiError(400, "A valid fromDate and toDate are required.");
      }

      fromDate = appTime(input.fromDate).startOf("day").toDate();
      toDate = appTime(input.toDate).endOf("day").toDate();

      if (fromDate > toDate) {
        throw new ApiError(400, "From date cannot be greater than to date.");
      }
    }

    const todayEnd = appTime(getAppDate()).endOf("day").toDate();
    if (toDate > todayEnd) {
      throw new ApiError(400, "Future date meal requests cannot be approved.");
    }

    const suppliedKey = input.idempotencyKey;
    if (
      suppliedKey !== undefined &&
      !/^[A-Za-z0-9._:-]{1,128}$/.test(suppliedKey)
    ) {
      throw new ApiError(
        400,
        "Idempotency-Key must be 1 to 128 URL-safe characters.",
      );
    }

    return {
      tenantId: input.tenantId,
      mealSessionId: input.mealSessionId,
      initiatedBy: input.initiatedBy,
      scope: input.scope,
      fromDate,
      toDate,
      idempotencyKey: suppliedKey ?? randomUUID(),
    };
  }

  private toScopeFilter(
    input: NormalizedApprovalJobInput,
  ): IApprovalScopeFilter {
    return {
      tenantId: input.tenantId,
      mealSessionId: input.mealSessionId,
      scope: input.scope,
      fromDate: input.fromDate,
      toDate: input.toDate,
    };
  }

  private sameScope(
    job: MealRequestApprovalJob,
    input: NormalizedApprovalJobInput,
  ): boolean {
    return (
      job.scope === input.scope &&
      job.fromDate?.getTime() === input.fromDate?.getTime() &&
      job.toDate.getTime() === input.toDate.getTime()
    );
  }

  private toProgress(
    job: MealRequestApprovalJob,
  ): IMealRequestApprovalJobProgress {
    return {
      jobId: job.id,
      status: job.status,
      totalCount: job.totalCount,
      processedCount: job.processedCount,
      approvedCount: job.approvedCount,
      skippedCount: job.skippedCount,
      failedCount: job.failedCount,
      progressPercent: calculateApprovalJobProgress({
        status: job.status,
        totalCount: job.totalCount,
        processedCount: job.processedCount,
        materializationComplete: job.materializationComplete,
        retryRequested: job.retryRequested,
      }),
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      lastHeartbeatAt: job.lastHeartbeatAt,
      retryCount: job.retryCount,
      lastError: job.lastError,
      errorCategory: job.errorCategory as
        | "validation"
        | "business"
        | "transient"
        | "internal"
        | null,
      errorCode: job.errorCode,
      diagnosticRef: job.diagnosticRef,
    };
  }

  private async materializeOneBatch(jobId: number, workerId: string) {
    try {
      await sequelize.transaction(async (transaction) => {
        const job = await mealRequestApprovalJobRepository.findJobForUpdate(
          jobId,
          transaction,
        );

        if (
          !job ||
          job.materializationComplete ||
          job.status === MealRequestApprovalJobStatus.FAILED ||
          job.status === MealRequestApprovalJobStatus.COMPLETED
        ) {
          return;
        }

        const now = new Date();
        if (job.nextRetryAt && job.nextRetryAt > now) return;

        const scope = this.scopeFromJob(job);
        const requestIds =
          job.requestCursorId >= job.maxRequestId
            ? []
            : await mealRequestApprovalJobRepository.findPendingRequestIds({
                scope,
                afterId: job.requestCursorId,
                maxId: job.maxRequestId,
                limit: env.MEAL_REQUEST_APPROVAL_BATCH_SIZE,
                transaction,
              });

        if (requestIds.length === 0) {
          await mealRequestApprovalJobRepository.updateJob(
            job.id,
            {
              status: MealRequestApprovalJobStatus.PROCESSING,
              materializationComplete: true,
              requestCursorId: job.maxRequestId,
              startedAt: job.startedAt ?? now,
              lastHeartbeatAt: now,
              nextRetryAt: null,
              lockedBy: workerId,
              lockedAt: now,
              leaseExpiresAt: null,
              lastError: null,
            },
            transaction,
          );
          await this.completeIfDrained(job.id, transaction);
          return;
        }

        await mealRequestApprovalJobRepository.createItems(
          job.id,
          requestIds,
          now,
          transaction,
        );
        await mealRequestApprovalJobRepository.updateJob(
          job.id,
          {
            status: MealRequestApprovalJobStatus.PROCESSING,
            totalCount: job.totalCount + requestIds.length,
            requestCursorId: requestIds[requestIds.length - 1]!,
            startedAt: job.startedAt ?? now,
            lastHeartbeatAt: now,
            nextRetryAt: null,
            lockedBy: workerId,
            lockedAt: now,
            leaseExpiresAt: null,
            lastError: null,
          },
          transaction,
        );
      });
    } catch (error) {
      await this.recordMaterializationFailure(jobId, error);
    }
  }

  private async recordMaterializationFailure(jobId: number, error: unknown) {
    const diagnosticRef = randomUUID();

    const errorCategory = this.getErrorCategory(error);
    const errorCode = this.getErrorCode(error);
    const permanentFailure = this.isPermanentFailure(error);

    logger.error(
      { error, jobId, diagnosticRef },
      "Meal request approval job materialization failed",
    );

    await sequelize.transaction(async (transaction) => {
      const job = await mealRequestApprovalJobRepository.findJobForUpdate(
        jobId,
        transaction,
      );

      if (
        !job ||
        job.status === MealRequestApprovalJobStatus.FAILED ||
        job.status === MealRequestApprovalJobStatus.COMPLETED
      ) {
        return;
      }

      const retryCount = job.retryCount + 1;

      const failed =
        permanentFailure ||
        retryCount >= env.MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS;

      const now = new Date();
      const nextRetryAt = failed
        ? null
        : new Date(now.getTime() + this.getRetryDelayMs(retryCount));
      await mealRequestApprovalJobRepository.updateJob(
        job.id,
        {
          retryCount,
          lastError: this.getSafeError(error),
          nextRetryAt,
          status: failed
            ? MealRequestApprovalJobStatus.FAILED
            : MealRequestApprovalJobStatus.PROCESSING,
          ...(failed ? { completedAt: now } : {}),
          lastHeartbeatAt: now,
          lockedBy: null,
          lockedAt: null,
          leaseExpiresAt: null,
          errorCategory,
          errorCode,
          diagnosticRef,
        },
        transaction,
      );
    });
  }

  private async claimBatch(
    jobId: number,
    workerId: string,
  ): Promise<ClaimedBatch | null> {
    return sequelize.transaction(async (transaction) => {
      const job = await mealRequestApprovalJobRepository.findJobById(
        jobId,
        transaction,
      );

      if (
        !job ||
        job.status === MealRequestApprovalJobStatus.FAILED ||
        job.status === MealRequestApprovalJobStatus.COMPLETED
      ) {
        return null;
      }

      const now = new Date();

      if (job.retryRequested) {
        const retryItems =
          await mealRequestApprovalJobRepository.findFailedItemsForRetry(
            job.id,
            env.MEAL_REQUEST_APPROVAL_BATCH_SIZE,
            transaction,
          );

        if (retryItems.length > 0) {
          const itemIds = retryItems.map((item) => item.id);
          const updated = await mealRequestApprovalJobRepository.updateItems(
            itemIds,
            {
              status: MealRequestApprovalJobItemStatus.PENDING,
              result: null,
              attemptCount: 0,
              availableAt: now,
              lockedBy: null,
              lockToken: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: null,
              errorCategory: null,
              errorCode: null,
              diagnosticRef: null,
            },
            transaction,
          );

          if (updated !== itemIds.length) {
            throw new Error("Approval job retry batch changed unexpectedly.");
          }

          const remainingFailed =
            await mealRequestApprovalJobRepository.countFailedItems(
              job.id,
              transaction,
            );

          await mealRequestApprovalJobRepository.incrementJobCounters(
            job.id,
            {
              failedCount: -itemIds.length,
              processedCount: -itemIds.length,
            },
            transaction,
          );
          await mealRequestApprovalJobRepository.updateActiveJob(
            job.id,
            {
              retryRequested: remainingFailed > 0,
              lastHeartbeatAt: now,
            },
            transaction,
          );
        } else {
          await mealRequestApprovalJobRepository.updateActiveJob(
            job.id,
            { retryRequested: false },
            transaction,
          );
        }
      }

      const expired = await mealRequestApprovalJobRepository.findExpiredItems(
        job.id,
        now,
        env.MEAL_REQUEST_APPROVAL_BATCH_SIZE,
        transaction,
      );
      let exhaustedCount = 0;

      if (expired.length > 0) {
        const exhausted = expired.filter(
          (item) => item.attemptCount >= env.MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS,
        );
        const retryable = expired.filter(
          (item) => item.attemptCount < env.MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS,
        );

        if (retryable.length > 0) {
          await mealRequestApprovalJobRepository.updateItems(
            retryable.map((item) => item.id),
            {
              status: MealRequestApprovalJobItemStatus.PENDING,
              availableAt: now,
              lockedBy: null,
              lockToken: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: SAFE_RETRY_ERROR,
            },
            transaction,
          );
        }

        if (exhausted.length > 0) {
          const ids = exhausted.map((item) => item.id);
          const updated = await mealRequestApprovalJobRepository.updateItems(
            ids,
            {
              status: MealRequestApprovalJobItemStatus.FAILED,
              lockedBy: null,
              lockToken: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: SAFE_RETRY_ERROR,
            },
            transaction,
          );

          if (updated !== ids.length) {
            throw new Error("Expired approval work changed unexpectedly.");
          }

          exhaustedCount = ids.length;
          await mealRequestApprovalJobRepository.incrementJobCounters(
            job.id,
            {
              failedCount: exhaustedCount,
              processedCount: exhaustedCount,
              retryCount: expired.length,
            },
            transaction,
          );
          await mealRequestApprovalJobRepository.updateActiveJob(
            job.id,
            { lastError: SAFE_RETRY_ERROR },
            transaction,
          );
        } else {
          await mealRequestApprovalJobRepository.incrementJobCounters(
            job.id,
            { retryCount: expired.length },
            transaction,
          );
          await mealRequestApprovalJobRepository.updateActiveJob(
            job.id,
            { lastError: SAFE_RETRY_ERROR },
            transaction,
          );
        }
      }

      const claimable =
        await mealRequestApprovalJobRepository.findClaimableItems(
          job.id,
          now,
          env.MEAL_REQUEST_APPROVAL_BATCH_SIZE,
          transaction,
        );

      if (claimable.length === 0) {
        await this.completeIfDrained(job.id, transaction);
        return null;
      }

      const lockToken = randomUUID();
      const itemIds = claimable.map((item) => item.id);
      const leaseExpiresAt = new Date(
        now.getTime() + env.MEAL_REQUEST_APPROVAL_LEASE_SECONDS * 1000,
      );
      const updated = await mealRequestApprovalJobRepository.claimItems(
        itemIds,
        {
          workerId,
          lockToken,
          now,
          leaseExpiresAt,
        },
        transaction,
      );

      if (updated !== itemIds.length) {
        throw new Error("Approval job claim batch changed unexpectedly.");
      }

      const updatedJob = await mealRequestApprovalJobRepository.updateActiveJob(
        job.id,
        {
          status: MealRequestApprovalJobStatus.PROCESSING,
          startedAt: job.startedAt ?? now,
          lastHeartbeatAt: now,
          lockedBy: workerId,
          lockedAt: now,
          leaseExpiresAt,
        },
        transaction,
      );

      if (updatedJob !== 1) {
        throw new Error("Approval job stopped while claiming work.");
      }

      return { lockToken };
    });
  }

  private async processClaimedBatch(jobId: number, lockToken: string) {
    const startedAt = Date.now();
    let result: {
      tenantId: number;
      mealSessionId: number;
      processedCount: number;
      approvedCount: number;
      skippedCount: number;
    } | null;

    try {
      result = await sequelize.transaction(async (transaction) => {
        const job = await mealRequestApprovalJobRepository.findJobById(
          jobId,
          transaction,
        );

        if (
          !job ||
          job.status === MealRequestApprovalJobStatus.FAILED ||
          job.status === MealRequestApprovalJobStatus.COMPLETED
        ) {
          return null;
        }

        const items = await mealRequestApprovalJobRepository.findClaimedItems(
          job.id,
          lockToken,
          transaction,
        );

        if (items.length === 0) return null;

        await mealSessionRepository.ensureSessionOpen(
          job.tenantId,
          job.mealSessionId,
          transaction,
          { lock: true, lockMode: "share" },
        );

        const scope = this.scopeFromJob(job);
        const requestIds = items.map((item) => item.mealRequestId);
        const requests =
          await mealRequestApprovalJobRepository.findRequestsForBatch({
            scope,
            requestIds,
            transaction,
          });
        const requestIdSet = new Set(requests.map((request) => request.id));
        const approvedAt = new Date();
        const [updatedRequestCount] =
          await mealRequestRepository.approvePendingRequestsByIds(
            {
              tenantId: job.tenantId,
              mealSessionId: job.mealSessionId,
              requestIds: requests.map((request) => request.id),
              managerId: job.initiatedBy,
              approvedAt,
            },
            transaction,
          );

        if (updatedRequestCount !== requests.length) {
          throw new Error("Pending meal requests changed during approval.");
        }

        await mealEntryGenerator.bulkCreateFromMealRequests(
          requests,
          transaction,
          { batchSize: env.MEAL_REQUEST_APPROVAL_BATCH_SIZE },
        );
        const activeAdmin = await membershipRepository.findAnyActiveAdmin(
          job.tenantId,
          transaction,
        );

        if (!activeAdmin) {
          throw new Error(`No active admin found for tenant ${job.tenantId}.`);
        }

        const notificationActorId = job.initiatedBy ?? activeAdmin.userId;

        const notificationActorType = job.initiatedBy ? "user" : "system";

        await mealRequestNotificationOutboxRepository.enqueue(
          requests.map((request) =>
            buildMealRequestNotificationEvent({
              eventType: MealRequestNotificationEventType.REQUEST_APPROVED,
              mealRequestId: request.id,
              tenantId: request.tenantId,
              mealSessionId: request.mealSessionId,
              userId: request.userId,
              targetDate: appTime(request.date).format("YYYY-MM-DD"),
              actorId: notificationActorId,
              actorType: notificationActorType,
            }),
          ),
          transaction,
        );

        const approvedItems = items.filter((item) =>
          requestIdSet.has(item.mealRequestId),
        );
        const skippedItems = items.filter(
          (item) => !requestIdSet.has(item.mealRequestId),
        );

        const approvedItemCount =
          await mealRequestApprovalJobRepository.updateItems(
            approvedItems.map((item) => item.id),
            {
              status: MealRequestApprovalJobItemStatus.COMPLETED,
              result: "approved",
              lockedBy: null,
              lockToken: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: null,
            },
            transaction,
          );
        const skippedItemCount =
          await mealRequestApprovalJobRepository.updateItems(
            skippedItems.map((item) => item.id),
            {
              status: MealRequestApprovalJobItemStatus.COMPLETED,
              result: "skipped",
              lockedBy: null,
              lockToken: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: null,
            },
            transaction,
          );

        if (
          approvedItemCount !== approvedItems.length ||
          skippedItemCount !== skippedItems.length
        ) {
          throw new Error("Approval job items changed during processing.");
        }

        const now = new Date();
        const progressJob =
          await mealRequestApprovalJobRepository.findJobForUpdate(
            job.id,
            transaction,
          );

        if (
          !progressJob ||
          progressJob.status === MealRequestApprovalJobStatus.FAILED ||
          progressJob.status === MealRequestApprovalJobStatus.COMPLETED
        ) {
          throw new ApiError(
            409,
            "Approval job stopped before its batch could be committed.",
          );
        }

        await mealRequestApprovalJobRepository.incrementJobCounters(
          job.id,
          {
            processedCount: items.length,
            approvedCount: approvedItems.length,
            skippedCount: skippedItems.length,
          },
          transaction,
        );
        await mealRequestApprovalJobRepository.updateJob(
          progressJob.id,
          {
            lastHeartbeatAt: now,
            lastError: null,
          },
          transaction,
        );

        await this.completeIfDrained(job.id, transaction);

        return {
          tenantId: job.tenantId,
          mealSessionId: job.mealSessionId,
          processedCount: items.length,
          approvedCount: approvedItems.length,
          skippedCount: skippedItems.length,
        };
      });
    } catch (error) {
      await this.recordBatchFailure(jobId, lockToken, error);
      return;
    }

    if (!result) return;

    logger.info(
      {
        jobId,
        tenantId: result.tenantId,
        mealSessionId: result.mealSessionId,
        processedCount: result.processedCount,
        approvedCount: result.approvedCount,
        skippedCount: result.skippedCount,
        durationMs: Date.now() - startedAt,
      },
      "Meal request approval batch committed",
    );
  }

  private async recordBatchFailure(
    jobId: number,
    lockToken: string,
    error: unknown,
  ) {
    logger.error({ error, jobId }, "Meal request approval batch failed");

    const sessionFailure =
      error instanceof ApiError &&
      (error.statusCode === 404 || error.statusCode === 409);

    const permanentFailure = this.isPermanentFailure(error);
    const diagnosticRef = randomUUID();

    const errorCategory = this.getErrorCategory(error);
    const errorCode = this.getErrorCode(error);

    await sequelize.transaction(async (transaction) => {
      const job = await mealRequestApprovalJobRepository.findJobForUpdate(
        jobId,
        transaction,
      );
      if (!job) return;

      const items = await mealRequestApprovalJobRepository.findClaimedItems(
        job.id,
        lockToken,
        transaction,
      );

      logger.error(
        {
          error,
          jobId,
          diagnosticRef,
          mealRequestIds: items.map((item) => item.mealRequestId),
        },
        "Meal request approval batch failed",
      );
      if (items.length === 0) return;

      const permanentlyFailed = permanentFailure
        ? items
        : items.filter(
            (item) =>
              item.attemptCount >= env.MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS,
          );
      const failedItemIds = new Set(permanentlyFailed.map((item) => item.id));
      const retryable = items.filter((item) => !failedItemIds.has(item.id));
      const now = new Date();

      if (permanentlyFailed.length > 0) {
        const updated = await mealRequestApprovalJobRepository.updateItems(
          permanentlyFailed.map((item) => item.id),
          {
            status: MealRequestApprovalJobItemStatus.FAILED,
            lockedBy: null,
            lockToken: null,
            lockedAt: null,
            leaseExpiresAt: null,
            lastError: this.getSafeError(error),
            errorCategory,
            errorCode,
            diagnosticRef,
          },
          transaction,
        );

        if (updated !== permanentlyFailed.length) {
          throw new Error("Failed approval work changed unexpectedly.");
        }
      }

      if (retryable.length > 0) {
        const attempt = Math.max(...retryable.map((item) => item.attemptCount));
        const backoffMs = this.getRetryDelayMs(attempt);

        const updated = await mealRequestApprovalJobRepository.updateItems(
          retryable.map((item) => item.id),
          {
            status: MealRequestApprovalJobItemStatus.PENDING,
            availableAt: new Date(now.getTime() + backoffMs),
            lockedBy: null,
            lockToken: null,
            lockedAt: null,
            leaseExpiresAt: null,
            lastError: this.getSafeError(error),
            errorCategory,
            errorCode,
            diagnosticRef,
          },
          transaction,
        );
        if (updated !== retryable.length) {
          throw new Error("Retryable approval work changed unexpectedly.");
        }
      }

      await mealRequestApprovalJobRepository.incrementJobCounters(
        job.id,
        {
          failedCount: permanentlyFailed.length,
          processedCount: permanentlyFailed.length,
          retryCount: 1,
        },
        transaction,
      );
      const updates = {
        lastError: this.getSafeError(error),
        errorCategory: this.getErrorCategory(error),
        errorCode: this.getErrorCode(error),
        diagnosticRef,
        lastHeartbeatAt: now,
        lockedBy: null,
        lockedAt: null,
        leaseExpiresAt: null,
      };

      if (sessionFailure) {
        await mealRequestApprovalJobRepository.updateJob(
          job.id,
          {
            ...updates,
            status: MealRequestApprovalJobStatus.FAILED,
            completedAt: now,
          },
          transaction,
        );
        return;
      }

      await mealRequestApprovalJobRepository.updateJob(
        job.id,
        updates,
        transaction,
      );
      await this.completeIfDrained(job.id, transaction);
    });
  }

  private async completeIfDrained(jobId: number, transaction: Transaction) {
    const job = await mealRequestApprovalJobRepository.findJobForUpdate(
      jobId,
      transaction,
    );

    if (
      !job ||
      !job.materializationComplete ||
      job.retryRequested ||
      job.status === MealRequestApprovalJobStatus.FAILED ||
      job.status === MealRequestApprovalJobStatus.COMPLETED
    ) {
      return;
    }

    const openItems = await mealRequestApprovalJobRepository.countOpenItems(
      job.id,
      transaction,
    );
    if (openItems > 0) return;

    const now = new Date();
    await mealRequestApprovalJobRepository.updateJob(
      job.id,
      {
        status:
          job.failedCount === 0
            ? MealRequestApprovalJobStatus.COMPLETED
            : MealRequestApprovalJobStatus.FAILED,
        completedAt: now,
        lastHeartbeatAt: now,
        lockedBy: null,
        lockedAt: null,
        leaseExpiresAt: null,
        ...(job.failedCount === 0
          ? {
              lastError: null,
              errorCategory: null,
              errorCode: null,
              diagnosticRef: null,
            }
          : {}),
      },
      transaction,
    );
  }

  private scopeFromJob(job: MealRequestApprovalJob): IApprovalScopeFilter {
    return {
      tenantId: job.tenantId,
      mealSessionId: job.mealSessionId,
      scope: job.scope,
      fromDate: job.fromDate,
      toDate: job.toDate,
    };
  }

  private getRetryDelayMs(attempt: number): number {
    const baseDelayMs = 1_000;
    const maximumDelayMs = 60_000;
    const exponentialDelay = Math.min(
      maximumDelayMs,
      baseDelayMs * 2 ** Math.max(0, attempt - 1),
    );

    return Math.floor(exponentialDelay * (0.5 + Math.random()));
  }

  private getErrorCategory(
    error: unknown,
  ): "validation" | "business" | "transient" | "internal" {
    if (!(error instanceof ApiError)) {
      return "internal";
    }

    if ([408, 425, 429].includes(error.statusCode)) {
      return "transient";
    }

    if (error.statusCode === 400 || error.statusCode === 422) {
      return "validation";
    }

    if (error.statusCode >= 400 && error.statusCode < 500) {
      return "business";
    }

    return "transient";
  }

  private getErrorCode(error: unknown): string {
    if (!(error instanceof ApiError)) {
      return "INTERNAL_ERROR";
    }

    if ([408, 425, 429].includes(error.statusCode)) {
      return `TRANSIENT_HTTP_${error.statusCode}`;
    }

    if (error.statusCode === 400 || error.statusCode === 422) {
      return `VALIDATION_HTTP_${error.statusCode}`;
    }

    if (error.statusCode >= 400 && error.statusCode < 500) {
      return `BUSINESS_HTTP_${error.statusCode}`;
    }

    return `TRANSIENT_HTTP_${error.statusCode}`;
  }

  private isPermanentFailure(error: unknown): boolean {
    return (
      error instanceof ApiError &&
      error.statusCode >= 400 &&
      error.statusCode < 500 &&
      ![408, 425, 429].includes(error.statusCode)
    );
  }

  private getSafeError(error: unknown): string {
    const category = this.getErrorCategory(error);

    switch (category) {
      case "validation":
        return "Approval could not be processed because the request data is invalid.";

      case "business":
        return "Approval could not be processed because of a business rule or state conflict.";

      case "transient":
        return SAFE_RETRY_ERROR;

      default:
        return "Approval processing failed. Contact support with the diagnostic reference.";
    }
  }
}

export const mealRequestApprovalJobService =
  new MealRequestApprovalJobService();
