import {
  SETTLEMENT_PAYMENT_METHODS,
  SETTLEMENT_STATUSES,
} from "../types/settlement.types";

import type {
  SettlementFilterDraft,
  SettlementFilterValues,
} from "../types/settlementFilter.types";

export const toSettlementDraft = (
  filters: SettlementFilterValues,
): SettlementFilterDraft => ({
  status: filters.status ?? "",
  paymentMethod: filters.paymentMethod ?? "",
  startDate: filters.startDate ?? "",
  endDate: filters.endDate ?? "",
  sortBy: filters.sortBy,
  sortOrder: filters.sortOrder,
});

export const fromSettlementDraft = (
  draft: SettlementFilterDraft,
): SettlementFilterValues => ({
  status: SETTLEMENT_STATUSES.includes(
    draft.status as (typeof SETTLEMENT_STATUSES)[number],
  )
    ? (draft.status as (typeof SETTLEMENT_STATUSES)[number])
    : undefined,

  paymentMethod: SETTLEMENT_PAYMENT_METHODS.includes(
    draft.paymentMethod as (typeof SETTLEMENT_PAYMENT_METHODS)[number],
  )
    ? (draft.paymentMethod as (typeof SETTLEMENT_PAYMENT_METHODS)[number])
    : undefined,

  startDate: draft.startDate || undefined,
  endDate: draft.endDate || undefined,
  sortBy: draft.sortBy,
  sortOrder: draft.sortOrder,
});

export const validateSettlementDraft = (
  draft: SettlementFilterDraft,
): string | null => {
  if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
    return "End date must be on or after start date.";
  }

  return null;
};

/**
 * Convert a local date into an ISO boundary.
 * This makes the entire selected end date inclusive.
 */
const toDateBoundary = (
  value: string,
  endOfDay = false,
): string | undefined => {
  if (!value) return undefined;

  const [year, month, day] = value.split("-").map(Number);

  const date = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);

  return date.toISOString();
};

export const toSettlementQueryParams = (
  filters: SettlementFilterValues,
  page: number,
  search: string,
  limit = 10,
) => ({
  page,
  limit,
  sortBy: filters.sortBy,
  sortOrder: filters.sortOrder,

  ...(search.trim() && { search: search.trim() }),
  ...(filters.status && { status: filters.status }),
  ...(filters.paymentMethod && {
    paymentMethod: filters.paymentMethod,
  }),

  ...(filters.startDate && {
    startDate: toDateBoundary(filters.startDate),
  }),

  ...(filters.endDate && {
    endDate: toDateBoundary(filters.endDate, true),
  }),
});

export const toSettlementSummaryParams = (filters: SettlementFilterValues) => ({
  ...(filters.status && { status: filters.status }),
  ...(filters.paymentMethod && {
    paymentMethod: filters.paymentMethod,
  }),

  ...(filters.startDate && {
    startDate: toDateBoundary(filters.startDate),
  }),

  ...(filters.endDate && {
    endDate: toDateBoundary(filters.endDate, true),
  }),
});

export const countSettlementFilters = (filters: SettlementFilterValues) =>
  [
    filters.status,
    filters.paymentMethod,
    filters.startDate,
    filters.endDate,
  ].filter(Boolean).length;
