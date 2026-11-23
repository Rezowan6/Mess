import { env } from "@/configs/env.js";
import type { Transaction } from "sequelize";
import { MealRequestNotificationOutbox } from "./mealRequestNotificationOutbox.model.js";

type NewMealRequestNotificationEvent = Pick<
  MealRequestNotificationOutbox,
  | "eventKey"
  | "eventType"
  | "mealRequestId"
  | "tenantId"
  | "mealSessionId"
  | "userId"
  | "actorId"
  | "actorType"
  | "notificationType"
  | "title"
  | "message"
>;

class MealRequestNotificationOutboxRepository {
  async enqueue(
    events: NewMealRequestNotificationEvent[],
    transaction: Transaction,
  ): Promise<void> {
    const now = new Date();

    for (
      let offset = 0;
      offset < events.length;
      offset += env.MEAL_NOTIFICATION_BATCH_SIZE
    ) {
      const batch = events
        .slice(offset, offset + env.MEAL_NOTIFICATION_BATCH_SIZE)
        .map((event) => ({
          ...event,
          createdAt: now,
          updatedAt: now,
        }));

      await MealRequestNotificationOutbox.bulkCreate(batch, {
        transaction,
        validate: true,
        ignoreDuplicates: true,
      });
    }
  }
}

export const mealRequestNotificationOutboxRepository =
  new MealRequestNotificationOutboxRepository();
