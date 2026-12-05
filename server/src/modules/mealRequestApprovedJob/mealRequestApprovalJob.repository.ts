import { BaseRepository } from "@/common/repo/base.repository.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { Op, Transaction, literal } from "sequelize";
import {
  MealRequestApprovalJobItemStatus,
  MealRequestApprovalJobStatus,
  MealRequestApprovalScope,
} from "./mealRequestApprovalJob.interface.js";
import { MealRequestApprovalJob } from "./mealRequestApprovalJob.model.js";
import { MealRequestApprovalJobItem } from "./mealRequestApprovalJobItem.model.js";

export interface IApprovalScopeFilter {
  tenantId: number;
  mealSessionId: number;
  scope: MealRequestApprovalScope;
  fromDate: Date | null;
  toDate: Date;
}

type JobUpdate = Partial<
  Pick<
    MealRequestApprovalJob,
    | "status"
    | "totalCount"
    | "processedCount"
    | "approvedCount"
    | "skippedCount"
    | "failedCount"
    | "requestCursorId"
    | "materializationComplete"
    | "retryRequested"
    | "startedAt"
    | "completedAt"
    | "lastHeartbeatAt"
    | "nextRetryAt"
    | "lockedBy"
    | "lockedAt"
    | "leaseExpiresAt"
    | "retryCount"
    | "lastError"
    | "errorCategory"
    | "errorCode"
    | "diagnosticRef"
  >
>;

export interface IJobCounterChange {
  processedCount?: number;
  approvedCount?: number;
  skippedCount?: number;
  failedCount?: number;
  retryCount?: number;
}

type ItemUpdate = Partial<
  Pick<
    MealRequestApprovalJobItem,
    | "status"
    | "result"
    | "attemptCount"
    | "availableAt"
    | "lockedBy"
    | "lockToken"
    | "lockedAt"
    | "leaseExpiresAt"
    | "lastError"
    | "errorCategory"
    | "errorCode"
    | "diagnosticRef"
  >
>;

class MealRequestApprovalJobRepository extends BaseRepository<MealRequestApprovalJob> {
  constructor() {
    super(MealRequestApprovalJob);
  }

  async findByIdempotencyKey(
    tenantId: number,
    mealSessionId: number,
    idempotencyKey: string,
    transaction?: Transaction,
  ) {
    return MealRequestApprovalJob.findOne({
      where: { tenantId, mealSessionId, idempotencyKey },
      ...(transaction ? { transaction } : {}),
    });
  }

  async findActiveDuplicate(
    input: IApprovalScopeFilter & { initiatedBy: number },
    transaction: Transaction,
  ) {
    return MealRequestApprovalJob.findOne({
      where: {
        tenantId: input.tenantId,
        mealSessionId: input.mealSessionId,
        initiatedBy: input.initiatedBy,
        scope: input.scope,
        fromDate: input.fromDate,
        toDate: input.toDate,
        status: {
          [Op.in]: [
            MealRequestApprovalJobStatus.PENDING,
            MealRequestApprovalJobStatus.PROCESSING,
          ],
        },
      },
      order: [["createdAt", "DESC"]],
      transaction,
    });
  }

  async findScopedJob(
    {
      id,
      tenantId,
      mealSessionId,
    }: { id: number; tenantId: number; mealSessionId: number },
    transaction?: Transaction,
  ) {
    return MealRequestApprovalJob.findOne({
      where: { id, tenantId, mealSessionId },
      ...(transaction ? { transaction } : {}),
    });
  }

  async findJobForUpdate(id: number, transaction: Transaction) {
    return MealRequestApprovalJob.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findJobById(id: number, transaction?: Transaction) {
    return MealRequestApprovalJob.findByPk(
      id,
      transaction ? { transaction } : undefined,
    );
  }

  async updateJob(
    id: number,
    updates: JobUpdate,
    transaction: Transaction,
  ): Promise<number> {
    const [affectedCount] = await MealRequestApprovalJob.update(updates, {
      where: { id },
      transaction,
    });

    return affectedCount;
  }

  async updateActiveJob(
    id: number,
    updates: JobUpdate,
    transaction: Transaction,
  ): Promise<number> {
    const [affectedCount] = await MealRequestApprovalJob.update(updates, {
      where: {
        id,
        status: {
          [Op.in]: [
            MealRequestApprovalJobStatus.PENDING,
            MealRequestApprovalJobStatus.PROCESSING,
          ],
        },
      },
      transaction,
    });

    return affectedCount;
  }

  async incrementJobCounters(
    id: number,
    changes: IJobCounterChange,
    transaction: Transaction,
  ): Promise<number> {
    const updates: Partial<
      Record<keyof IJobCounterChange, ReturnType<typeof literal>>
    > = {};

    const counters = [
      ["processedCount", "processed_count", changes.processedCount],
      ["approvedCount", "approved_count", changes.approvedCount],
      ["skippedCount", "skipped_count", changes.skippedCount],
      ["failedCount", "failed_count", changes.failedCount],
      ["retryCount", "retry_count", changes.retryCount],
    ] as const;

    for (const [field, column, amount] of counters) {
      if (amount === undefined || amount === 0) continue;

      const operator = amount < 0 ? "-" : "+";
      updates[field] = literal(
        `\`${column}\` ${operator} ${Math.abs(Math.trunc(amount))}`,
      );
    }

    if (Object.keys(updates).length === 0) return 0;

    const [affectedCount] = await MealRequestApprovalJob.update(updates, {
      where: { id },
      transaction,
    });

    return affectedCount;
  }

  async findRunnableJobs(limit: number) {
    const now = new Date();

    return MealRequestApprovalJob.findAll({
      where: {
        status: {
          [Op.in]: [
            MealRequestApprovalJobStatus.PENDING,
            MealRequestApprovalJobStatus.PROCESSING,
          ],
        },
        [Op.or]: [
          {
            [Op.and]: [
              { materializationComplete: false },
              {
                [Op.or]: [
                  { nextRetryAt: null },
                  { nextRetryAt: { [Op.lte]: now } },
                ],
              },
            ],
          },
          literal(
            "EXISTS (SELECT 1 FROM meal_request_approval_job_items AS approval_items WHERE approval_items.job_id = MealRequestApprovalJob.id AND approval_items.status = 'pending' AND approval_items.available_at <= NOW())",
          ),
          literal(
            "EXISTS (SELECT 1 FROM meal_request_approval_job_items AS approval_items WHERE approval_items.job_id = MealRequestApprovalJob.id AND approval_items.status = 'processing' AND approval_items.lease_expires_at <= NOW())",
          ),
          {
            [Op.and]: [
              { retryRequested: true },
              literal(
                "EXISTS (SELECT 1 FROM meal_request_approval_job_items AS approval_items WHERE approval_items.job_id = MealRequestApprovalJob.id AND approval_items.status = 'failed')",
              ),
            ],
          },
        ],
      },
      attributes: ["id"],
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
      limit,
    });
  }

  async findFailedItemsForRetry(
    jobId: number,
    limit: number,
    transaction: Transaction,
  ) {
    return MealRequestApprovalJobItem.findAll({
      where: {
        jobId,
        status: MealRequestApprovalJobItemStatus.FAILED,
      },
      attributes: ["id"],
      order: [["id", "ASC"]],
      limit,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async countFailedItems(jobId: number, transaction: Transaction) {
    return MealRequestApprovalJobItem.count({
      where: {
        jobId,
        status: MealRequestApprovalJobItemStatus.FAILED,
      },
      transaction,
    });
  }

  async getMaxRequestId(
    scope: IApprovalScopeFilter,
    transaction: Transaction,
  ): Promise<number> {
    const where = this.getScopeWhere(scope);
    const maxId = await MealRequest.max("id", {
      where,
      transaction,
    });

    return Number(maxId) || 0;
  }

  async findPendingRequestIds({
    scope,
    afterId,
    maxId,
    limit,
    transaction,
  }: {
    scope: IApprovalScopeFilter;
    afterId: number;
    maxId: number;
    limit: number;
    transaction: Transaction;
  }): Promise<number[]> {
    const requests = await MealRequest.findAll({
      where: {
        ...this.getScopeWhere(scope),
        status: "pending",
        id: {
          [Op.gt]: afterId,
          [Op.lte]: maxId,
        },
      },
      attributes: ["id"],
      order: [["id", "ASC"]],
      limit,
      transaction,
      raw: true,
    });

    return requests.map((request) => request.id);
  }

  async createItems(
    jobId: number,
    requestIds: number[],
    now: Date,
    transaction: Transaction,
  ) {
    if (requestIds.length === 0) return;

    await MealRequestApprovalJobItem.bulkCreate(
      requestIds.map((mealRequestId) => ({
        jobId,
        mealRequestId,
        status: MealRequestApprovalJobItemStatus.PENDING,
        result: null,
        attemptCount: 0,
        availableAt: now,
        lockedBy: null,
        lockToken: null,
        lockedAt: null,
        leaseExpiresAt: null,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      })),
      { transaction, validate: true },
    );
  }

  async findExpiredItems(
    jobId: number,
    now: Date,
    limit: number,
    transaction: Transaction,
  ) {
    return MealRequestApprovalJobItem.findAll({
      where: {
        jobId,
        status: MealRequestApprovalJobItemStatus.PROCESSING,
        leaseExpiresAt: { [Op.lte]: now },
      },
      order: [["id", "ASC"]],
      limit,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findClaimableItems(
    jobId: number,
    now: Date,
    limit: number,
    transaction: Transaction,
  ) {
    return MealRequestApprovalJobItem.findAll({
      where: {
        jobId,
        status: MealRequestApprovalJobItemStatus.PENDING,
        availableAt: { [Op.lte]: now },
      },
      order: [["id", "ASC"]],
      limit,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async claimItems(
    ids: number[],
    {
      workerId,
      lockToken,
      now,
      leaseExpiresAt,
    }: {
      workerId: string;
      lockToken: string;
      now: Date;
      leaseExpiresAt: Date;
    },
    transaction: Transaction,
  ): Promise<number> {
    if (ids.length === 0) return 0;

    const [affectedCount] = await MealRequestApprovalJobItem.update(
      {
        status: MealRequestApprovalJobItemStatus.PROCESSING,
        attemptCount: literal("attempt_count + 1"),
        lockedBy: workerId,
        lockToken,
        lockedAt: now,
        leaseExpiresAt,
      },
      {
        where: {
          id: { [Op.in]: ids },
          status: MealRequestApprovalJobItemStatus.PENDING,
        },
        transaction,
      },
    );

    return affectedCount;
  }

  async findClaimedItems(
    jobId: number,
    lockToken: string,
    transaction: Transaction,
  ) {
    return MealRequestApprovalJobItem.findAll({
      where: {
        jobId,
        lockToken,
        status: MealRequestApprovalJobItemStatus.PROCESSING,
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async updateItems(
    ids: number[],
    updates: ItemUpdate,
    transaction: Transaction,
  ): Promise<number> {
    if (ids.length === 0) return 0;

    const [affectedCount] = await MealRequestApprovalJobItem.update(updates, {
      where: { id: { [Op.in]: ids } },
      transaction,
    });

    return affectedCount;
  }

  async countOpenItems(jobId: number, transaction: Transaction) {
    return MealRequestApprovalJobItem.count({
      where: {
        jobId,
        status: {
          [Op.in]: [
            MealRequestApprovalJobItemStatus.PENDING,
            MealRequestApprovalJobItemStatus.PROCESSING,
          ],
        },
      },
      transaction,
    });
  }

  async findRequestsForBatch({
    scope,
    requestIds,
    transaction,
  }: {
    scope: IApprovalScopeFilter;
    requestIds: number[];
    transaction: Transaction;
  }) {
    if (requestIds.length === 0) return [];

    return MealRequest.findAll({
      where: {
        ...this.getScopeWhere(scope),
        id: { [Op.in]: requestIds },
        status: "pending",
      },
      attributes: [
        "id",
        "tenantId",
        "mealSessionId",
        "userId",
        "date",
        "breakfast",
        "lunch",
        "dinner",
        "guestMeal",
      ],
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  private getScopeWhere(scope: IApprovalScopeFilter) {
    return {
      tenantId: scope.tenantId,
      mealSessionId: scope.mealSessionId,
      ...(scope.fromDate
        ? { date: { [Op.between]: [scope.fromDate, scope.toDate] } }
        : { date: { [Op.lte]: scope.toDate } }),
    };
  }
}

export const mealRequestApprovalJobRepository =
  new MealRequestApprovalJobRepository();
