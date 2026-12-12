import { Op } from "sequelize";
import { BaseRepository } from "@/common/repo/base.repository.js";
import { BillingReconciliationJob } from "./billingReconciliationJob.model.js";
import { ReconciliationJobStatus } from "./billingReconciliationJob.interface.js";
import sequelize from "@/configs/db.js";

class BillingReconciliationJobRepository extends BaseRepository<BillingReconciliationJob> {
  constructor() {
    super(BillingReconciliationJob);
  }

  async findNextPendingJob(
    workerId: string,
    leaseMs: number,
  ): Promise<BillingReconciliationJob | null> {
    const now = new Date();
    const leaseExpires = new Date(now.getTime() + leaseMs);

    return sequelize.transaction(async (transaction) => {
      const job = await BillingReconciliationJob.findOne({
        where: {
          [Op.or]: [
            {
              status: {
                [Op.in]: [
                  ReconciliationJobStatus.PENDING,
                  ReconciliationJobStatus.RETRYING,
                ],
              },
              availableAt: { [Op.lte]: now },
            },
            {
              status: ReconciliationJobStatus.PROCESSING,
              leaseExpiresAt: { [Op.lte]: now },
            },
          ],
        },
        order: [["availableAt", "ASC"]],
        lock: transaction.LOCK.UPDATE,
        skipLocked: true,
        transaction,
      });

      if (!job) return null;

      if (job.attempts >= job.maxAttempts) {
        await job.update(
          {
            status: ReconciliationJobStatus.FAILED,
            lockedBy: null,
            lockedAt: null,
            leaseExpiresAt: null,
          },
          { transaction },
        );
        return null;
      }

      await job.update(
        {
          status: ReconciliationJobStatus.PROCESSING,
          lockedBy: workerId,
          lockedAt: now,
          leaseExpiresAt: leaseExpires,
          lastHeartbeatAt: now,
          attempts: job.attempts + 1,
        },
        { transaction },
      );

      return job;
    });
  }

  async markCompleted(id: number, resultSummary: string): Promise<void> {
    await this.update(
      { id, status: ReconciliationJobStatus.PROCESSING },
      {
        status: ReconciliationJobStatus.COMPLETED,
        resultSummary,
        lockedBy: null,
        lockedAt: null,
        leaseExpiresAt: null,
        lastError: null,
      },
    );
  }

  async markFailed(
    id: number,
    error: string,
    nextAvailableAt: Date,
  ): Promise<void> {
    const job = await this.findById(id);
    if (!job || job.status !== ReconciliationJobStatus.PROCESSING) return;

    const hasAttemptsRemaining = job.attempts < job.maxAttempts;

    await this.update(
      { id, status: ReconciliationJobStatus.PROCESSING },
      {
        status: hasAttemptsRemaining
          ? ReconciliationJobStatus.RETRYING
          : ReconciliationJobStatus.FAILED,
        lastError: error,
        availableAt: nextAvailableAt,
        lockedBy: null,
        lockedAt: null,
        leaseExpiresAt: null,
      },
    );
  }

  async findByIdempotencyKey(
    key: string,
  ): Promise<BillingReconciliationJob | null> {
    return this.findOne({ idempotencyKey: key });
  }
}

export const billingReconciliationJobRepository =
  new BillingReconciliationJobRepository();
