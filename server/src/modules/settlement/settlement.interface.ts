import type { IMealSessionReq } from "@/modules/mealSession/mealSession.interface.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";

export const SETTLEMENT_STATUS = [
  "PENDING",
  "PAID",
  "AWAITING_CONFIRMATION",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
  "EXPIRED",
] as const;

export type SettlementStatus = (typeof SETTLEMENT_STATUS)[number];

export const SETTLEMENT_PAYMENT_METHOD = [
  "CASH",
  "BKASH",
  "NAGAD",
  "ROCKET",
  "BANK",
  "OTHER",
] as const;

export type SettlementPaymentMethod =
  (typeof SETTLEMENT_PAYMENT_METHOD)[number];

export const SETTLEMENT_RESOLUTION_OUTCOME = [
  "VERIFIED_COMPLETED",
  "CANCELLED_NO_PAYMENT",
  "REFUNDED_OR_REVERSED",
] as const;

export type SettlementResolutionOutcome =
  (typeof SETTLEMENT_RESOLUTION_OUTCOME)[number];

export interface ICreateSettlementInput {
  memberId: number;
  payerId: number;
  payeeId: number;
  amount?: number;
  currency?: string;
  paymentMethodId?: string | null;
  paymentMethod: SettlementPaymentMethod;
  transactionReference?: string | null;
  idempotencyKey?: string | null;
  note?: string | null;
}

export type IUpdateSettlementInput = Partial<
  Pick<ICreateSettlementInput, "transactionReference" | "note">
>;

export type SelfServiceAllowedRole = Exclude<MemberShipRole, "systemOwner">;

export interface ISettlementContext {
  tenantId: number;
  mealSessionId: number;
  session: IMealSessionReq;
  userId: number;
  role: SelfServiceAllowedRole;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface ISettlementScope {
  tenantId: number;
  mealSessionId: number;
}

export interface ISettlementListQuery {
  page: number;
  limit: number;
  sortBy: "createdAt" | "amount" | "status";
  sortOrder: "ASC" | "DESC";
  search?: string;
  status?: SettlementStatus;
  memberId?: number;
  payerId?: number;
  payeeId?: number;
  paymentMethod?: SettlementPaymentMethod;
  startDate?: Date;
  endDate?: Date;
}

export interface ISettlementSummaryQuery extends Omit<
  ISettlementListQuery,
  "page" | "limit" | "sortBy" | "sortOrder" | "search"
> {}

export interface IResolveSettlementDisputeInput {
  outcome: SettlementResolutionOutcome;
  reason: string;
  reference?: string | null;
}

// The signed-in user viewing settlements, used to compute allowed actions
export interface ISettlementViewer {
  userId: number;
  role: MemberShipRole;
}

export interface INewSettlementAttemptInput {
  paymentMethod?: SettlementPaymentMethod;
  paymentMethodId?: string | null;
  note?: string | null;
  idempotencyKey?: string | null;
}

export interface IMySettlementListQuery {
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
  status?: SettlementStatus;
}
