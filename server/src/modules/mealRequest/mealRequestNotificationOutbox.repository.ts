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
    for (
      let offset = 0;
      offset < events.length;
      offset += env.MEAL_NOTIFICATION_BATCH_SIZE
    ) {
      await MealRequestNotificationOutbox.bulkCreate(
        events.slice(offset, offset + env.MEAL_NOTIFICATION_BATCH_SIZE),
        {
          transaction,
          validate: true,
          ignoreDuplicates: true,
        },
      );
    }
  }
}

export const mealRequestNotificationOutboxRepository =
  new MealRequestNotificationOutboxRepository();
