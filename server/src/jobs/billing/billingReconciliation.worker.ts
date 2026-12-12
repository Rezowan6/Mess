import { logger } from "@/utils/logger.js";
import { billingReconciliationJobRepository } from "../../modules/payment/reconciliation/billingReconciliationJob.repository.js";
import { billingReconciliationService } from "../../modules/payment/reconciliation/billingReconciliation.service.js";
import { ReconciliationOperationType } from "../../modules/payment/reconciliation/billingReconciliationJob.interface.js";

const WORKER_NAME = "billing-reconciliation";
const LEASE_MS = 30000;

let isRunning = false;

export const startBillingReconciliationWorker = async (): Promise<void> => {
  if (isRunning) return;
  isRunning = true;
  logger.info(`Starting ${WORKER_NAME} worker...`);

  const workerId = `${WORKER_NAME}-${process.pid}`;

  const run = async () => {
    if (!isRunning) return;
    try {
      const job = await billingReconciliationJobRepository.findNextPendingJob(
        workerId,
        LEASE_MS,
      );
      if (!job) {
        setTimeout(run, 2000);
        return;
      }

      logger.info(
        `Processing reconciliation job ${job.id} (${job.operationType})`,
      );

      if (
        job.operationType === ReconciliationOperationType.PROCESS_GATEWAY_EVENT
      ) {
        await billingReconciliationService.processGatewayEvent(job.id);
      } else if (
        job.operationType ===
        ReconciliationOperationType.ACTIVATE_VERIFIED_SUBSCRIPTION
      ) {
        await billingReconciliationService.activateVerifiedSubscription(job.id);
      } else {
        await billingReconciliationJobRepository.markFailed(
          job.id,
          `Unsupported operation type: ${job.operationType}`,
          new Date(Date.now() + 60000),
        );
      }

      setTimeout(run, 100);
    } catch (error) {
      logger.error({ error }, `${WORKER_NAME} worker error`);
      setTimeout(run, 5000);
    }
  };

  void run();
};

export const stopBillingReconciliationWorker = async (): Promise<void> => {
  isRunning = false;
  logger.info(`Stopping ${WORKER_NAME} worker...`);
};
