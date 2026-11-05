import type { ISessionScope } from "@/types/scope.interface.js";
import type { MemberShipRole } from "@/middlewares/role.middleware.js";

export const SETTLEMENT_PARTY_ROLES = ["PAYER", "PAYEE"] as const;
export type SettlementPartyRole = (typeof SETTLEMENT_PARTY_ROLES)[number];

export const SETTLEMENT_CONFIRMATION_ACTIONS = [
  "MARKED_PAID",
  "CONFIRMED_RECEIVED",
  "ADMIN_APPROVED",
  "REJECTED",
  "DISPUTED",
] as const;
export type SettlementConfirmationAction =
  (typeof SETTLEMENT_CONFIRMATION_ACTIONS)[number];

export const SETTLEMENT_CONFIRMATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "DISPUTED",
] as const;
export type SettlementConfirmationStatus =
  (typeof SETTLEMENT_CONFIRMATION_STATUSES)[number];

export interface ISettlementConfirmationContext extends ISessionScope {
  userId: number;
  role: MemberShipRole;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface ISettlementConfirmationCreateInput {
  tenantId: number;
  settlementId: string;
  userId: number;
  partyRole: SettlementPartyRole;
  action: SettlementConfirmationAction;
  status: SettlementConfirmationStatus;
  note: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  confirmedAt: Date | null;
}

export interface ISettlementConfirmationPagination {
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
}

export interface IMarkSettlementPaidInput {
  transactionReference?: string;
  note?: string;
}

export interface ISettlementConfirmationNoteInput {
  note?: string;
}

export interface ISettlementConfirmationReasonInput {
  reason: string;
}
