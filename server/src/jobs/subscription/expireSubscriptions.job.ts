import { Op } from "sequelize";

import { logger } from "@/utils/logger.js";

import { Subscription } from "@/modules/subscription/subscription.model.js";
import { SubscriptionStatus } from "@/modules/subscription/subscription.interface.js";

let timer: NodeJS.Timeout | undefined;

export const expireSubscriptionsJob = (): void => {
  const run = async () => {
    try {
      const [updatedCount] = await Subscription.update(
        {
          status: SubscriptionStatus.EXPIRED,
        },
        {
          where: {
            status: SubscriptionStatus.ACTIVE,
            endDate: {
              [Op.lt]: new Date(),
            },
          },
        },
      );

      logger.info(
        `Subscription expiry job completed. Expired: ${updatedCount}`,
      );
    } catch (error) {
      logger.error({ error }, "Subscription expiry job failed");
    }
  };

  void run();

  timer = setInterval(
    () => {
      void run();
    },
    60 * 60 * 1000,
  );
};

export const stopExpireSubscriptionsJob = async (): Promise<void> => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
};
