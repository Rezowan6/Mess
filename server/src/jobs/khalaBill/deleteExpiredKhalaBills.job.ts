import { env } from "@/configs/env.js";
import { khalaBillService } from "@/modules/khalaBill/khalaBill.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteExpiredKhalaBillsJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "0 22 * * *",
    async () => {
      try {
        const deletedCount =
          await khalaBillService.purgeExpiredDeletedKhalaBills();

        logger.info(
          {
            deletedCount,
            retentionDays: 7,
          },
          "Expired soft-deleted khala bills permanently deleted",
        );
      } catch (error) {
        logger.error(
          { error },
          "Failed to permanently delete expired khala bills",
        );
      }
    },
    {
      name: "delete-expired-khala-bills",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteExpiredKhalaBillsJob = (): void => {
  job?.stop();
  job = null;
};
