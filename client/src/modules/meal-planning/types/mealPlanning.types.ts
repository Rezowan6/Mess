export type IMealType = "breakfast" | "lunch" | "dinner" | "guestMeal";
export type IRejectableMealType = Exclude<IMealType, "guestMeal">;

export interface IMealPlanningQuery {
  meal: IMealType;
  cursor?: number;
  limit?: number;
  search?: string;
}

export interface IMealPlanningMember {
  userId: number;
  status: string;
  date: string;
  updatedAt: string;
  createdAt: string;

  memberName: string;
  meal: number;
  avatar: string | null;
}

export interface IMealPlanningSummary {
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
  totalMeals: number;
}

export interface IMealPlanningResponse {
  data: {
    summary: IMealPlanningSummary;
    date: string;
    meal: IMealType;
    members: IMealPlanningMember[];
    nextCursor: number | null;
    totalMembers: number;
  };
}
