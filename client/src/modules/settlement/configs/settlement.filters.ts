import { formatStatusLabel } from "@/shared/utils/status.utils";

import {
  SETTLEMENT_PAYMENT_METHODS,
  SETTLEMENT_STATUSES,
} from "../types/settlement.types";
import type { SettlementFilterValues } from "../types/settlementFilter.types";

export const DEFAULT_SETTLEMENT_FILTERS: SettlementFilterValues = {
  sortBy: "createdAt",
  sortOrder: "DESC",
};

export const SETTLEMENT_STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  ...SETTLEMENT_STATUSES.map((status) => ({
    label: formatStatusLabel(status),
    value: status,
  })),
];

export const SETTLEMENT_PAYMENT_OPTIONS = [
  { label: "All methods", value: "" },
  ...SETTLEMENT_PAYMENT_METHODS.map((method) => ({
    label: formatStatusLabel(method),
    value: method,
  })),
];

export const SETTLEMENT_SORT_BY_OPTIONS = [
  { label: "Created date", value: "createdAt" },
  { label: "Amount", value: "amount" },
  { label: "Status", value: "status" },
] as const;

export const SETTLEMENT_SORT_ORDER_OPTIONS = [
  { label: "Newest first", value: "DESC" },
  { label: "Oldest first", value: "ASC" },
] as const;
