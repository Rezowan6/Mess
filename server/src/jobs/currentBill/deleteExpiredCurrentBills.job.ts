import { env } from "@/configs/env.js";
import { currentBillService } from "@/modules/currentBill/currentBill.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteExpiredCurrentBillsJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "0 22 * * *",
    async () => {
      try {
        const deletedCount =
          await currentBillService.purgeExpiredDeletedCurrentBills();

        logger.info(
          {
            deletedCount,
            retentionDays: 7,
          },
          "Expired soft-deleted current bills permanently deleted",
        );
      } catch (error) {
        logger.error(
          { error },
          "Failed to permanently delete expired current bills",
        );
      }
    },
    {
      name: "delete-expired-current-bills",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteExpiredCurrentBillsJob = (): void => {
  job?.stop();
  job = null;
};
