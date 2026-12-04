import type {
  SettlementConfirmationActionType,
  SettlementConfirmationStatus,
} from "../types/settlementConfirmation.types";
import { CONFIRMATION_ACTION } from "@/shared/constants/settlement.constants";

export const SETTLEMENT_CONFIRMATION_REQUEST_ACTIONS = [
  CONFIRMATION_ACTION.MARK_PAID,
  CONFIRMATION_ACTION.CONFIRM_RECEIVED,
  CONFIRMATION_ACTION.APPROVE_MANAGER_PAYMENT,
  CONFIRMATION_ACTION.REJECT,
  CONFIRMATION_ACTION.DISPUTE,
] as const satisfies readonly SettlementConfirmationActionType[];

export const SETTLEMENT_CONFIRMATION_ACTIONS =
  SETTLEMENT_CONFIRMATION_REQUEST_ACTIONS;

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
