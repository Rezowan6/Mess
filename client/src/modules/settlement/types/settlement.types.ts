import {
  PAYMENT_METHODS as SETTLEMENT_PAYMENT_METHODS,
  type PaymentMethod,
} from "@/shared/constants/paymentMethod";
import {
  SETTLEMENT_STATUS,
  type SettlementAction,
  type SettlementStatus,
} from "@/shared/constants/settlement.constants";
import type { ApiResponse } from "@/shared/types/api.types";

export { SETTLEMENT_PAYMENT_METHODS };
export { SETTLEMENT_STATUS };
export type SettlementPaymentMethod = PaymentMethod;
export type { SettlementAction, SettlementStatus };

export const SETTLEMENT_STATUSES: readonly SettlementStatus[] =
  Object.values(SETTLEMENT_STATUS);


export const SETTLEMENT_RESOLUTION_OUTCOMES = [
  "VERIFIED_COMPLETED",
  "CANCELLED_NO_PAYMENT",
  "REFUNDED_OR_REVERSED",
] as const;

export type SettlementResolutionOutcome =
  (typeof SETTLEMENT_RESOLUTION_OUTCOMES)[number];

export interface ISettlementUserSummary {
  id: number;
  name: string;
  avatar: string | null;
}

export interface ISettlementConfirmationSummary {
  id: string;
  userId: number;
  partyRole: "PAYER" | "PAYEE";
  action: string;
  status: string;
  confirmedAt: string | null;
  createdAt: string;
}

export interface ISettlement {
  id: string;
  tenantId: number;
  mealSessionId: number;
  memberId: number;
  payerId: number;
  payeeId: number;
  amount: string;
  currency: string;
  attemptNumber: number;
  previousAttemptId: string | null;
  rootSettlementId: string | null;
  status: SettlementStatus;
  paymentMethodId: string | null;
  paymentMethod: SettlementPaymentMethod;
  paymentProviderSnapshot: string | null;
  accountLast4: string | null;
  transactionReference: string | null;
  idempotencyKey: string | null;
  note: string | null;
  calculationSnapshot: Record<string, unknown>;
  balanceBefore: string | null;
  balanceAfter: string | null;
  initiatedBy: number;
  initiatedAt: string | null;
  paidAt: string | null;
  cancelledBy: number | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  disputedBy: number | null;
  disputedAt: string | null;
  disputeReason: string | null;
  resolvedBy: number | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  resolutionType: SettlementResolutionOutcome | null;
  resolutionReference: string | null;
  // Computed by the server policy for the signed-in user
  allowedActions?: SettlementAction[];
  createdAt: string;
  updatedAt: string;
  member?: ISettlementUserSummary;
  payer?: ISettlementUserSummary;
  payee?: ISettlementUserSummary;
  mealSession?: {
    id: number;
    month: number;
    year: number;
  };
  confirmations?: ISettlementConfirmationSummary[];
}

export interface ISettlementListParams {
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "amount" | "status";
  sortOrder?: "ASC" | "DESC";
  status?: SettlementStatus;
  memberId?: number;
  payerId?: number;
  payeeId?: number;
  paymentMethod?: SettlementPaymentMethod;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface ISettlementSummaryTotals {
  count: number;
  amount: string;
}

// Same shape as the server's getSettlementSummary
export interface ISettlementSummary {
  totalCount: number;
  totalAmount: string;
  statusTotals: Record<SettlementStatus, ISettlementSummaryTotals>;
  paymentMethodTotals: Record<
    SettlementPaymentMethod,
    ISettlementSummaryTotals
  >;
}

export type ISettlementSummaryResponse = ApiResponse<ISettlementSummary>;

export type ISettlementListResponse = ApiResponse<ISettlement[]>;
export type ISettlementDetailResponse = ApiResponse<ISettlement>;

export type ICreateSettlementDto = {
  memberId: number;
  payerId: number;
  payeeId: number;
  amount?: number;
  currency?: string;
  paymentMethod: SettlementPaymentMethod;
  paymentMethodId?: string | null;
  transactionReference?: string | null;
  note?: string | null;
  idempotencyKey?: string;
};

export type ICreateSettlementFromCalculationDto = Omit<
  ICreateSettlementDto,
  "amount" | "currency"
>;

export type IUpdateSettlementDto = Partial<
  Pick<ICreateSettlementDto, "transactionReference" | "note">
>;

export type ICancelSettlementDto = {
  reason: string;
};

export type IResolveSettlementDisputeDto = {
  outcome: SettlementResolutionOutcome;
  reason: string;
  reference?: string;
};
export type INewSettlementAttemptDto = {
  paymentMethod?: SettlementPaymentMethod;
  paymentMethodId?: string | null;
  note?: string | null;
  idempotencyKey?: string;
};
