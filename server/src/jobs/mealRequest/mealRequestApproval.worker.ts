import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";
import { hostname } from "node:os";
import { randomUUID } from "node:crypto";
import { mealRequestApprovalJobService } from "@/modules/mealRequest/mealRequestApprovalJob.service.js";

let workerTask: ReturnType<typeof cron.schedule> | null = null;
let activeCycle: Promise<void> | null = null;
const workerInstanceId = randomUUID();

const runWorkerCycle = async (): Promise<void> => {
  const workerId = `${hostname().slice(0, 32)}:${process.pid}:${workerInstanceId}`;
  const workers = Array.from(
    { length: env.MEAL_REQUEST_APPROVAL_WORKER_CONCURRENCY },
    async () => {
      try {
        await mealRequestApprovalJobService.processOneBatch(workerId);
      } catch (error) {
        logger.error(
          { error, workerId },
          "Meal request approval worker failed",
        );
      }
    },
  );

  await Promise.all(workers);
};

export const startMealRequestApprovalWorker = (): void => {
  if (workerTask) return;

  workerTask = cron.schedule(
    "*/2 * * * * *",
    async () => {
      if (activeCycle) return;

      activeCycle = runWorkerCycle().finally(() => {
        activeCycle = null;
      });

      await activeCycle;
    },
    {
      name: "meal-request-approval-worker",
      noOverlap: true,
    },
  );
};

export const stopMealRequestApprovalWorker = async (): Promise<void> => {
  workerTask?.stop();
  workerTask = null;

  if (activeCycle) {
    await activeCycle;
  }
};
