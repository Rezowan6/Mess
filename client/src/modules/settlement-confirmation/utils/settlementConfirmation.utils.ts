import { SETTLEMENT_CONFIRMATION_STATUS_LABELS } from "../configs/settlementConfirmation.config";
import type {
  SettlementConfirmationAction,
  SettlementConfirmationStatus,
} from "../types/settlementConfirmation.types";
import type { IBadgeVariant } from "@/shared/components/ui/Badge";

import type { ToneName } from "@/shared/constants/tone.constants";

// The colour of the dot in the history timeline
export const getSettlementConfirmationTone = (
  action: SettlementConfirmationAction,
): ToneName => {
  switch (action) {
    case "MARKED_PAID":
      return "warning";
    case "CONFIRMED_RECEIVED":
    case "ADMIN_APPROVED":
      return "success";
    case "REJECTED":
    case "DISPUTED":
      return "danger";
    default:
      return "info";
  }
};

const RECORD_ACTION_LABELS: Record<SettlementConfirmationAction, string> = {
  MARKED_PAID: "Mark Paid",
  CONFIRMED_RECEIVED: "Confirm Received",
  ADMIN_APPROVED: "Admin Approved",
  REJECTED: "Reject",
  DISPUTED: "Dispute",
};

export const formatSettlementConfirmationAction = (
  action: SettlementConfirmationAction,
) => RECORD_ACTION_LABELS[action];

export const formatSettlementConfirmationStatus = (
  status: SettlementConfirmationStatus,
) => SETTLEMENT_CONFIRMATION_STATUS_LABELS[status];

export const getSettlementConfirmationActionVariant = (
  action: SettlementConfirmationAction,
): IBadgeVariant => {
  switch (action) {
    case "MARKED_PAID":
      return "soft-warning";
    case "CONFIRMED_RECEIVED":
    case "ADMIN_APPROVED":
      return "soft-success";
    case "REJECTED":
    case "DISPUTED":
      return "soft-error";
    default:
      return "soft-info";
  }
};

export const getSettlementConfirmationStatusVariant = (
  status: SettlementConfirmationStatus,
): IBadgeVariant => {
  switch (status) {
    case "CONFIRMED":
      return "soft-success";
    case "REJECTED":
    case "DISPUTED":
      return "soft-error";
    case "PENDING":
      return "soft-warning";
    default:
      return "soft-info";
  }
};

export const trimOptionalValue = (value?: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};
