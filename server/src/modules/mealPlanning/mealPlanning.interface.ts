import { MealRequestStatus } from "../mealRequest/mealRequest.interface.js";

export const MEAL_PLANNING_MEALS = [
  "breakfast",
  "lunch",
  "dinner",
  "guestMeal",
] as const;

export type MealPlanningMeal = (typeof MEAL_PLANNING_MEALS)[number];
export type RejectableMealPlanningMeal = Exclude<MealPlanningMeal, "guestMeal">;

export interface IMealPlanningMember {
  userId: number;

  date: Date;
  status: MealRequestStatus;
  updatedAt: Date;
  createdAt: Date;

  memberName: string;
  meal: number;
  avatar?: string | null;
}

export interface IMealPlanningSummary {
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
  totalMeals: number;
}

export interface IMealPlanningResponse {
  date: Date;
  summary: IMealPlanningSummary;
  meal: MealPlanningMeal;
  members: IMealPlanningMember[];
  nextCursor: number | null;

  totalMembers: number;
  memberCounts: IMealMemberCounts;
}

export interface IMealMemberCounts {
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
}

export interface IDailyMealPlanningQuery {
  meal: MealPlanningMeal;
  cursor?: number;
  limit: number;
  search?: string;
}

export interface IRejectMealPayload {
  tenantId: number;
  mealSessionId: number;
  userId: number;
  managerId: number;
  meal: RejectableMealPlanningMeal;
}
