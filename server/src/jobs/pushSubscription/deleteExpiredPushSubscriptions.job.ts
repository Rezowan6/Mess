import { env } from "@/configs/env.js";
import { pushService } from "@/modules/pushSubscription/push.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteExpiredPushSubscriptionsJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "20 3 * * *",
    async () => {
      try {
        const deletedCount = await pushService.cleanupExpiredSubscriptions();

        logger.info(
          { deletedCount },
          "Expired push subscriptions cleanup completed",
        );
      } catch (error) {
        logger.error(
          { error },
          "Failed to clean up expired push subscriptions",
        );
      }
    },
    {
      name: "delete-expired-push-subscriptions",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteExpiredPushSubscriptionsJob = (): void => {
  job?.stop();
  job = null;
};
