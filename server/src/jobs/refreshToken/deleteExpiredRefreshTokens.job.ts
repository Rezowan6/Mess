import { env } from "@/configs/env.js";
import { cleanupExpiredRefreshTokens } from "@/modules/refreshToken/refreshToken.service.js";
import { logger } from "@/utils/logger.js";
import cron from "node-cron";

let job: ReturnType<typeof cron.schedule> | null = null;

export const deleteExpiredRefreshTokensJob = (): void => {
  if (job) return;

  job = cron.schedule(
    "35 3 * * *",
    async () => {
      try {
        const deletedCount = await cleanupExpiredRefreshTokens();
        logger.info(
          { deletedCount },
          "Expired refresh token cleanup completed",
        );
      } catch (error) {
        logger.error({ error }, "Failed to clean up expired refresh tokens");
      }
    },
    {
      name: "delete-expired-refresh-tokens",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopDeleteExpiredRefreshTokensJob = (): void => {
  job?.stop();
  job = null;
};
