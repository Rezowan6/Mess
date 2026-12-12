import { logger } from "@/utils/logger.js";
import { billingReconciliationJobRepository } from "../../modules/payment/reconciliation/billingReconciliationJob.repository.js";
import { billingReconciliationService } from "../../modules/payment/reconciliation/billingReconciliation.service.js";
import { ReconciliationOperationType } from "../../modules/payment/reconciliation/billingReconciliationJob.interface.js";

const WORKER_NAME = "billing-reconciliation";
const LEASE_MS = 30000;

let isRunning = false;
let activeCycle: Promise<void> | null = null;
let pollTimer: NodeJS.Timeout | null = null;

const scheduleNextCycle = (delayMs: number): void => {
  if (!isRunning) return;

  if (pollTimer) clearTimeout(pollTimer);

  pollTimer = setTimeout(() => {
    pollTimer = null;
    startCycle();
  }, delayMs);
  pollTimer.unref();
};

const runCycle = async (): Promise<void> => {
  if (!isRunning) return;

  const workerId = `${WORKER_NAME}-${process.pid}`;

  try {
    const job = await billingReconciliationJobRepository.findNextPendingJob(
      workerId,
      LEASE_MS,
    );

    if (!job) {
      scheduleNextCycle(2000);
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

    scheduleNextCycle(100);
  } catch (error) {
    logger.error({ error }, `${WORKER_NAME} worker error`);
    scheduleNextCycle(5000);
  }
};

function startCycle(): void {
  if (!isRunning || activeCycle) return;

  activeCycle = runCycle().finally(() => {
    activeCycle = null;
  });
}

export const startBillingReconciliationWorker = async (): Promise<void> => {
  if (isRunning) return;

  isRunning = true;
  logger.info(`Starting ${WORKER_NAME} worker...`);
  startCycle();
};

export const stopBillingReconciliationWorker = async (): Promise<void> => {
  isRunning = false;

  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }

  if (activeCycle) {
    await activeCycle;
  }

  logger.info(`Stopped ${WORKER_NAME} worker.`);
};
