import type {
  SettlementConfirmationActionType,
  SettlementConfirmationStatus,
} from "../types/settlementConfirmation.types";

export const SETTLEMENT_CONFIRMATION_ACTIONS = [
  "mark-paid",
  "confirm-received",
  "approve-manager-payment",
  "reject",
  "dispute",
] as const satisfies readonly SettlementConfirmationActionType[];

export const SETTLEMENT_CONFIRMATION_ACTION_LABELS: Record<
  SettlementConfirmationActionType,
  string
> = {
  "mark-paid": "Mark Paid",
  "confirm-received": "Confirm Received",
  "approve-manager-payment": "Approve Payment",
  reject: "Reject",
  dispute: "Dispute",
};

export const SETTLEMENT_CONFIRMATION_STATUS_LABELS: Record<
  SettlementConfirmationStatus,
  string
> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  DISPUTED: "Disputed",
};

export const SETTLEMENT_CONFIRMATION_MESSAGES = {
  myHistory: {
    empty: {
      title: "No confirmation records",
      description: "Your submitted settlement confirmations will appear here.",
    },
    error: {
      title: "Unable to load confirmations",
      description: "Please try again or refresh the page.",
    },
  },
  history: {
    empty: {
      title: "No settlement history",
      description: "No confirmation activity was found for this settlement.",
    },
    error: {
      title: "Unable to load settlement history",
      description: "Please try again to load the confirmation activity.",
    },
  },
} as const;

export const SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE = 20;
