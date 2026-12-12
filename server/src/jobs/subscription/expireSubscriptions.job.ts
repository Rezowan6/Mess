import { Op } from "sequelize";
import { logger } from "@/utils/logger.js";
import { Subscription } from "@/modules/subscription/subscription.model.js";
import { SubscriptionStatus } from "@/modules/subscription/subscription.interface.js";
import { workerRegistry } from "@/modules/systemMonitoring/workers/systemMonitoringWorkerRegistry.service.js";

let timer: NodeJS.Timeout | undefined;
const WORKER_NAME = "expire-subscriptions";

export const expireSubscriptionsJob = (): void => {
  workerRegistry.noteStarted(WORKER_NAME, "cleanup");

  const run = async () => {
    try {
      const now = new Date();
      const [updatedCount] = await Subscription.update(
        { status: SubscriptionStatus.EXPIRED },
        {
          where: {
            status: SubscriptionStatus.ACTIVE,
            endDate: { [Op.lt]: now },
          },
        },
      );
      logger.info(
        { count: updatedCount },
        "Subscription expiry job completed.",
      );
      workerRegistry.updateHeartbeat(WORKER_NAME);
    } catch (error) {
      logger.error({ error }, "Subscription expiry job failed");
      workerRegistry.markError(
        WORKER_NAME,
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  };

  void run();
  timer = setInterval(run, 60 * 60 * 1000);
};

export const stopExpireSubscriptionsJob = async (): Promise<void> => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
    await workerRegistry.markStopped(WORKER_NAME);
  }
};
