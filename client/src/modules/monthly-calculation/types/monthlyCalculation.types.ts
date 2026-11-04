export interface IMonthlyCalculationMember {
  userId: number;
  pendingSettlementId?: string | null;
  name: string;
  email: string;
  avatar: string | null;
  totalMeal: number;
  normalMealCost: number;
  deposit: number;
  memberCost: number;
  partyCost: number;
  eggCost: number;
  balance: number;
  status: "Payable" | "Received" | "Settled";
  settlementId: string | null;
  settlementStatus:
    | "PENDING"
    | "PAID"
    | "AWAITING_CONFIRMATION"
    | "COMPLETED"
    | "CANCELLED"
    | "DISPUTED"
    | "EXPIRED"
    | null;

  payeeId: number | null;
  payerId: number | null;
}

export interface IMonthlyCalculation {
  totalExpense: number;
  totalPartyExpense: number;
  totalEggCost: number;
  totalMealCost: number;
  totalRiceExpense: number;
  totalSoldProductAmount: number;
  totalDeposit: string;
  grandTotalMeals: number;
  mealRate: number;
  members?: IMonthlyCalculationMember[];
  month: string;
  year: number;
}
