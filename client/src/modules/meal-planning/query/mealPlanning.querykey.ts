import type { InvalidationContext } from "@/shared/types/invalidation.types";
import type { IMealPlanningQuery } from "../types/mealPlanning.types";

export const mealPlannings = {
  all: ({ tenantId, mealSessionId }: InvalidationContext) =>
    ["meal-planning", tenantId, mealSessionId] as const,

  daily: ({
    tenantId,
    mealSessionId,
    meal,
    cursor,
    limit,
    search,
  }: InvalidationContext & IMealPlanningQuery) =>
    [
      "meal-planning",
      tenantId,
      mealSessionId,
      "daily",
      meal,
      cursor ?? null,
      limit ?? null,
      search ?? null,
    ] as const,
};
