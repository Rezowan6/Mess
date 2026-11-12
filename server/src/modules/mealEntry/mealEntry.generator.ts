import { Transaction } from "sequelize";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { mealEntryRepository } from "./mealEntry.repository.js";

class MealEntryGenerator {
  async createFromMealRequest(
    request: MealRequest,
    transaction: Transaction | null,
  ) {
    const exists = await mealEntryRepository.existsByRequest({
      tenantId: request.tenantId,
      mealRequestId: request.id,
      transaction,
    });

    if (exists) {
      return exists;
    }
    return mealEntryRepository.createWithOptions(
      {
        tenantId: request.tenantId,
        mealSessionId: request.mealSessionId,
        mealRequestId: request.id,
        userId: request.userId,

        date: request.date,

        breakfast: request.breakfast,
        lunch: request.lunch,
        dinner: request.dinner,

        guestMeal: request.guestMeal ?? 0,
      },
      {
        transaction: transaction ?? null,
      },
    );
  }

  async bulkCreateFromMealRequests(
    requests: MealRequest[],
    transaction: Transaction,
  ) {
    const firstRequest = requests[0];
    if (!firstRequest) {
      return [];
    }

    if (requests.some((request) => request.tenantId !== firstRequest.tenantId)) {
      throw new Error("Meal entry batch must be scoped to one tenant.");
    }

    const existingEntries =
      await mealEntryRepository.findExistingByRequests({
        tenantId: firstRequest.tenantId,
        mealRequestIds: requests.map((request) => request.id),
        transaction,
      });
    const existingRequestIds = new Set(
      existingEntries.map((entry) => entry.mealRequestId),
    );
    const entries = requests
      .filter((request) => !existingRequestIds.has(request.id))
      .map((request) => ({
        tenantId: request.tenantId,
        userId: request.userId,
        mealSessionId: request.mealSessionId,
        mealRequestId: request.id,
        date: request.date,
        breakfast: request.breakfast ?? 0,
        lunch: request.lunch ?? 0,
        dinner: request.dinner ?? 0,
        guestMeal: request.guestMeal ?? 0,
      }));

    if (entries.length === 0) return [];

    return mealEntryRepository.bulkCreateMealEntries(entries, transaction);
  }
}

export const mealEntryGenerator = new MealEntryGenerator();
