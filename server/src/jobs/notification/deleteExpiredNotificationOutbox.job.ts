import { env } from "@/configs/env.js";
import { notificationOutboxService } from "@/modules/notification/notificationOutbox.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteExpiredNotificationOutboxJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "30 3 * * *",
    async () => {
      try {
        const result = await notificationOutboxService.cleanup();

        logger.info(
          {
            deletedChildren: result.deletedChildren,
            deletedParents: result.deletedParents,
            retentionDays: env.NOTIFICATION_OUTBOX_RETENTION_DAYS,
          },
          "Notification outbox retention cleanup completed",
        );
      } catch (error) {
        logger.error(
          { error },
          "Failed to run notification outbox retention cleanup",
        );
      }
    },
    {
      name: "delete-expired-notification-outbox",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteExpiredNotificationOutboxJob = (): void => {
  job?.stop();
  job = null;
};
