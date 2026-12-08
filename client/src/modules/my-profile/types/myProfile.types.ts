import type {
  SettlementAction,
  SettlementStatus,
} from "@/shared/constants/settlement.constants";
import type { SettlementResolutionOutcome } from "@/modules/settlement/types/settlement.types";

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
  attemptNumber: number;
  previousAttemptId: string | null;
  rootSettlementId: string | null;
  resolutionType: SettlementResolutionOutcome | null;
  paymentProviderSnapshot: string | null;
  accountLast4: string | null;
  allowedActions: SettlementAction[];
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
    status: SettlementStatus;
    payer?: {
      id: number;
      name: string | null;
      email: string;
      avatar: string | null;
    };
    attemptNumber: number;
    previousAttemptId: string | null;
    rootSettlementId: string | null;
    resolutionType: SettlementResolutionOutcome | null;
    paymentProviderSnapshot: string | null;
    accountLast4: string | null;
    allowedActions: SettlementAction[];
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
    depositDate?: string;
    trxId?: string | null;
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
