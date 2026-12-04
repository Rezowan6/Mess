// Settlement (the record in the settlements table)
export const SETTLEMENT_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  AWAITING_CONFIRMATION: "AWAITING_CONFIRMATION",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  DISPUTED: "DISPUTED",
  EXPIRED: "EXPIRED",
} as const;

export type SettlementStatus =
  (typeof SETTLEMENT_STATUS)[keyof typeof SETTLEMENT_STATUS];

export const SETTLEMENT_ACTION = {
  UPDATE: "UPDATE",
  CANCEL: "CANCEL",
  MARK_PAID: "MARK_PAID",
  CONFIRM_RECEIVED: "CONFIRM_RECEIVED",
  ADMIN_APPROVE: "ADMIN_APPROVE",
  REJECT: "REJECT",
  DISPUTE: "DISPUTE",
  RESOLVE_DISPUTE: "RESOLVE_DISPUTE",
  ESCALATE_DISPUTE: "ESCALATE_DISPUTE",
  NEW_ATTEMPT: "NEW_ATTEMPT",
} as const;

export type SettlementAction =
  (typeof SETTLEMENT_ACTION)[keyof typeof SETTLEMENT_ACTION];

// Settlements that are not finished yet
export const OPEN_SETTLEMENT_STATUSES: readonly SettlementStatus[] = [
  SETTLEMENT_STATUS.PENDING,
  SETTLEMENT_STATUS.AWAITING_CONFIRMATION,
];

// What the monthly calculation says about a member
export const CALCULATION_STATUS = {
  PAYABLE: "Payable",
  RECEIVED: "Received",
  SETTLED: "Settled",
  PAID: "Paid",
} as const;

export type CalculationStatus =
  (typeof CALCULATION_STATUS)[keyof typeof CALCULATION_STATUS];

// The action a user submits (the last part of the API path)
export const CONFIRMATION_ACTION = {
  MARK_PAID: "mark-paid",
  CONFIRM_RECEIVED: "confirm-received",
  REJECT: "reject",
  DISPUTE: "dispute",
  APPROVE_MANAGER_PAYMENT: "approve-manager-payment",
} as const;

export type ConfirmationActionType =
  (typeof CONFIRMATION_ACTION)[keyof typeof CONFIRMATION_ACTION];

// The action as it is saved in a confirmation record
export const CONFIRMATION_RECORD_ACTION = {
  MARKED_PAID: "MARKED_PAID",
  CONFIRMED_RECEIVED: "CONFIRMED_RECEIVED",
  ADMIN_APPROVED: "ADMIN_APPROVED",
  REJECTED: "REJECTED",
  DISPUTED: "DISPUTED",
} as const;

export type ConfirmationRecordAction =
  (typeof CONFIRMATION_RECORD_ACTION)[keyof typeof CONFIRMATION_RECORD_ACTION];

export const CONFIRMATION_RECORD_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  REJECTED: "REJECTED",
  DISPUTED: "DISPUTED",
} as const;

export const PARTY_ROLE = {
  PAYER: "PAYER",
  PAYEE: "PAYEE",
} as const;
