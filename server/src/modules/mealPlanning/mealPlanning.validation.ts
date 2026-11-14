import { z } from "zod";

export const mealPlanningMealSchema = z.enum([
  "breakfast",
  "lunch",
  "dinner",
  "guestMeal",
]);

export const dailyMealPlanningQuerySchema = z.object({
  meal: mealPlanningMealSchema.default("breakfast"),
  cursor: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().min(1).max(100).optional(),
});
