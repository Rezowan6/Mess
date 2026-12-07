import { Transaction } from "sequelize";

interface IUpsertDto {
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal?: number;
}
export interface IUpsertPayload {
  tenantId: number;
  mealSessionId: number;
  userId: number;
  payload: IUpsertDto;
}

export interface IGenerateDailyMealRequestPayload {
  tenantId: number;
  date: Date;
}

export interface IGetMealPreferencesBySession {
  tenantId: number;
  mealSessionId: number;
}

export interface ICopyMealPreferencePayload {
  tenantId: number;
  currentMealSessionId: number;
  transaction: Transaction;
}

export interface IMealPreferenceWithUser {
  userId: number;
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;

  user: {
    id: number;
    name: string;
    avatar: string | null;
    email?: string;
  };
}
