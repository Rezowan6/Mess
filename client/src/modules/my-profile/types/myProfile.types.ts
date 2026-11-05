import type { SettlementStatus } from "@/shared/constants/settlement.constants";

export interface IMealCalculationSummary {
  totalMeal: number;
  deposit: number;
  mealRate: number;
  memberCost: number;
  normalMealCost: number;
  partyCost: number;
  balance: number;
  eggCost: number;
  status: "Received" | "Settled" | "Payable" | "Paid";
}

export interface mealSummary {
  breakfast: number;
  lunch: number;
  dinner: number;
  total: number;
}

export interface IMyProfileSettlement {
  id: string;
  memberId: number;
  payerId: number;
  payeeId: number;
  amount: string;
  status: SettlementStatus;
}

export interface IMyProfile {
  member: {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
  };

  summary: IMealCalculationSummary;

  settlement: IMyProfileSettlement | null;
  settlementRecipientId: number | null;

  managerApprovalSettlement: {
    id: string;
    memberId: number;
    payerId: number;
    payeeId: number;
    amount: string;
    status: "AWAITING_CONFIRMATION";
    payer?: {
      id: number;
      name: string | null;
      email: string;
      avatar: string | null;
    };
  } | null;

  mealSummary: mealSummary;

  eggSummary: {
    totalEgg: number;
    eggRate: number;
    eggCost: number;
  };

  deposits: {
    id: number;
    amount: number;
    paymentMethod: string;
    createdAt: string;
  }[];

  eggs: {
    id: number;
    tenantId: number;
    mealSessionId: number;
    memberId: number;
    createdBy: number;
    eggDate: string;
    quantity: number | string;
    createdAt: string;
  }[];

  meals: {
    date: string;
    breakfast: string;
    lunch: string;
    dinner: string;
    guestMeal: string;
  }[];
}
