import type { ApiResponse } from "@/shared/types/api.types";
import {
  CONFIRMATION_RECORD_ACTION,
  CONFIRMATION_RECORD_STATUS,
  type ConfirmationRecordAction,
  type SettlementStatus,
} from "@/shared/constants/settlement.constants";
import type { SettlementResolutionOutcome } from "@/modules/settlement/types/settlement.types";

export const SETTLEMENT_CONFIRMATION_ACTIONS =
  CONFIRMATION_RECORD_ACTION;
export const SETTLEMENT_CONFIRMATION_STATUSES =
  CONFIRMATION_RECORD_STATUS;

export const SETTLEMENT_PARTY_ROLES = ["PAYER", "PAYEE"] as const;

export type SettlementConfirmationAction = ConfirmationRecordAction;
export type SettlementConfirmationStatus =
  (typeof CONFIRMATION_RECORD_STATUS)[keyof typeof CONFIRMATION_RECORD_STATUS];
export type SettlementPartyRole = (typeof SETTLEMENT_PARTY_ROLES)[number];
export type SettlementConfirmationActionType =
  | "mark-paid"
  | "confirm-received"
  | "approve-manager-payment"
  | "reject"
  | "dispute";

export interface ISettlementConfirmationUser {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
}

export interface ISettlementConfirmationSettlementSummary {
  id: string;
  status: SettlementStatus;
  amount: string;
  currency: string;
  attemptNumber: number;
  memberId: number;
  payerId: number;
  payeeId: number;
  resolutionType: SettlementResolutionOutcome | null;
  previousAttemptId: string | null;
  rootSettlementId: string | null;
  paymentProviderSnapshot: string | null;
  accountLast4: string | null;
  member?: {
    id: number;
    name: string;
    avatar: string | null;
  };
  payer?: {
    id: number;
    name: string;
    avatar: string | null;
  };
  payee?: {
    id: number;
    name: string;
    avatar: string | null;
  };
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
  settlement?: ISettlementConfirmationSettlementSummary;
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
