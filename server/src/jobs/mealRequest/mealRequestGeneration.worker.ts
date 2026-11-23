import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import {
  recordWorkerHeartbeat,
  recordBatchThroughput,
  recordJobCompleted,
  recordJobFailed,
  createScopedMetrics,
} from "@/utils/metrics.js";
import cron from "node-cron";
import { hostname } from "node:os";
import { randomUUID } from "node:crypto";
import { mealRequestGenerationJobService } from "@/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.js";

let workerTask: ReturnType<typeof cron.schedule> | null = null;
let activeCycle: Promise<void> | null = null;
const workerInstanceId = randomUUID();

const runWorkerCycle = async (): Promise<void> => {
  const workers = Array.from(
    { length: env.MEAL_REQUEST_GENERATION_WORKER_CONCURRENCY },
    async (_, index) => {
      const workerId = `${hostname().slice(0, 32)}:${process.pid}:${workerInstanceId}:meal-generation:${index}`;
      const m = createScopedMetrics({ workerId, jobType: "generation" });

      const startTime = Date.now();
      try {
        m.recordWorkerHeartbeat(workerId);
        await mealRequestGenerationJobService.processOneBatch(workerId);
        const durationMs = Date.now() - startTime;
        m.recordBatchThroughput("generation", 1, durationMs);
        recordJobCompleted("generation", { workerId });
      } catch (error) {
        const durationMs = Date.now() - startTime;
        m.recordBatchThroughput("generation", 0, durationMs);
        recordJobFailed("generation", { workerId });
        logger.error(
          { error, workerId, durationMs },
          "Meal request generation worker failed",
        );
      }
    },
  );

  await Promise.all(workers);
};

export const startMealRequestGenerationWorker = (): void => {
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
      name: "meal-request-generation-worker",
      noOverlap: true,
    },
  );
};

export const stopMealRequestGenerationWorker = async (): Promise<void> => {
  workerTask?.stop();
  workerTask = null;

  if (activeCycle) {
    await activeCycle;
  }
};
