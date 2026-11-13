import { env } from "@/configs/env.js";
import { userService } from "@/modules/user/user.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteUnverifiedUsersJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "*/5 * * * *",
    async () => {
      try {
        const deletedCount =
          await userService.deleteUnverifiedInactiveUsers();

        logger.info(
          { deletedCount },
          "Unverified inactive user cleanup completed",
        );
      } catch (error) {
        logger.error(
          { error },
          "Failed to clean up unverified inactive users",
        );
      }
    },
    {
      name: "delete-unverified-inactive-users",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteUnverifiedUsersJob = (): void => {
  job?.stop();
  job = null;
};
