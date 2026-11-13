export const MealRequestGenerationJobStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestGenerationJobStatus =
  (typeof MealRequestGenerationJobStatus)[keyof typeof MealRequestGenerationJobStatus];

export const MealRequestGenerationJobStage = {
  GENERATING: "generating",
  APPROVING: "approving",
} as const;

export type MealRequestGenerationJobStage =
  (typeof MealRequestGenerationJobStage)[keyof typeof MealRequestGenerationJobStage];

export interface IAutoMealPreference {
  id: number;
  userId: number;
  breakfast: number | string;
  lunch: number | string;
  dinner: number | string;
  guestMeal: number | string;
}

export interface IAutoMealRequestCandidate {
  tenantId: number;
  mealSessionId: number;
  userId: number;
  date: Date;
  calendarDate: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
  status: "pending";
}

export interface IAutoMealRequestBatch {
  requests: IAutoMealRequestCandidate[];
  duplicatePreferenceCount: number;
  invalidPreferenceCount: number;
}
