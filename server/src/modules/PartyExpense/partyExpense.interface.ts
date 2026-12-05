export interface ICreatePartyExpenseDto {
  tenantId: number;
  createdBy: number;
  mealSessionId: number;
  amount: number;
  description?: string | null;
  date: Date;
}
