import type {
  SettlementPaymentMethod,
  SettlementStatus,
} from "./settlement.types";

export type SettlementSortBy = "createdAt" | "amount" | "status";
export type SettlementSortOrder = "ASC" | "DESC";

export interface SettlementFilterValues {
  status?: SettlementStatus;
  paymentMethod?: SettlementPaymentMethod;
  startDate?: string;
  endDate?: string;
  sortBy: SettlementSortBy;
  sortOrder: SettlementSortOrder;
}

export interface SettlementFilterDraft {
  status: string;
  paymentMethod: string;
  startDate: string;
  endDate: string;
  sortBy: SettlementSortBy;
  sortOrder: SettlementSortOrder;
}
