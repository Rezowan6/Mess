import { Op, Transaction } from "sequelize";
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

    return sequelize.transaction(async (t) => {
      const job = await BillingReconciliationJob.findOne({
        where: {
          status: ReconciliationJobStatus.PENDING,
          availableAt: { [Op.lte]: now },
        },
        order: [["availableAt", "ASC"]],
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!job) return null;

      await job.update(
        {
          status: ReconciliationJobStatus.PROCESSING,
          lockedBy: workerId,
          lockedAt: now,
          leaseExpiresAt: leaseExpires,
          lastHeartbeatAt: now,
          attempts: job.attempts + 1,
        },
        { transaction: t },
      );

      return job;
    });
  }

  async markCompleted(id: number, resultSummary: string): Promise<void> {
    await this.update(
      { id },
      {
        status: ReconciliationJobStatus.COMPLETED,
        resultSummary,
        leaseExpiresAt: null,
      },
    );
  }

  async markFailed(
    id: number,
    error: string,
    nextAvailableAt: Date,
  ): Promise<void> {
    await this.update(
      { id },
      {
        status: ReconciliationJobStatus.FAILED,
        lastError: error,
        availableAt: nextAvailableAt,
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
