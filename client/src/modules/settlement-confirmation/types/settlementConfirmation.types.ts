import type { ApiResponse } from "@/shared/types/api.types";

export const SETTLEMENT_CONFIRMATION_ACTIONS = [
  "MARKED_PAID",
  "CONFIRMED_RECEIVED",
  "ADMIN_APPROVED",
  "REJECTED",
  "DISPUTED",
] as const;

export const SETTLEMENT_CONFIRMATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "DISPUTED",
] as const;

export const SETTLEMENT_PARTY_ROLES = ["PAYER", "PAYEE"] as const;

export type SettlementConfirmationAction =
  (typeof SETTLEMENT_CONFIRMATION_ACTIONS)[number];
export type SettlementConfirmationStatus =
  (typeof SETTLEMENT_CONFIRMATION_STATUSES)[number];
export type SettlementPartyRole = (typeof SETTLEMENT_PARTY_ROLES)[number];
export type SettlementConfirmationActionType =
  | "mark-paid"
  | "confirm-received"
  | "approve-manager-payment"
  | "reject"
  | "dispute";

export interface ISettlementConfirmationUser {
  id: number;
  name: string | null;
  email: string;
  avatar: string | null;
}

export interface ISettlementConfirmationRecord {
  id: string;
  tenantId: number;
  settlementId: string;
  userId: number;
  partyRole: SettlementPartyRole;
  action: SettlementConfirmationAction;
  status: SettlementConfirmationStatus;
  note: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user?: ISettlementConfirmationUser;
}

export interface ISettlementConfirmationListParams {
  page?: number;
  limit?: number;
  sortOrder?: "ASC" | "DESC";
}

export type ISettlementConfirmationListResponse = ApiResponse<
  ISettlementConfirmationRecord[]
>;
export type ISettlementConfirmationDetailResponse =
  ApiResponse<ISettlementConfirmationRecord>;

export interface ISettlementConfirmationActionPayload {
  note?: string;
  reason?: string;
  transactionReference?: string;
}
