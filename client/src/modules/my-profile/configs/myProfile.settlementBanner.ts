import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock3,
  HandCoins,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import {
  CALCULATION_STATUS,
  SETTLEMENT_STATUS,
} from "@/shared/constants/settlement.constants";

import type { SettlementBanner } from "../components/settlement/SettlementBanner";
import type { IMyProfile } from "../types/myProfile.types";
import type { ProfileSettlementState } from "../utils/myProfile.settlement";
import type { ProfileSettlementModal } from "./myProfile.settlement.config";

export interface SettlementBannerAction {
  label: string;
  variant: "pay" | "premium";
  modal: ProfileSettlementModal;
  disabled?: boolean;
}
type BannerProps = ComponentProps<typeof SettlementBanner>;

export interface SettlementBannerConfig {
  tone: BannerProps["tone"];
  icon: LucideIcon;
  title: string;
  description: string;
  status?: BannerProps["status"];
  action?: SettlementBannerAction;
}

// One entry per state. To change a text or add a state, only this function changes.
export const getSettlementBannerConfig = (
  state: ProfileSettlementState,
  profile: IMyProfile,
): SettlementBannerConfig | null => {
  switch (state.kind) {
    case "completed":
      return {
        tone: "success",
        icon: CheckCircle2,
        title: "Payment Verified",
        description: "Your settlement has been successfully completed.",
        status: SETTLEMENT_STATUS.COMPLETED,
      };

    case "disputed":
      return {
        tone: "warning",
        icon: CircleAlert,
        title: "Settlement Disputed",
        description: "This settlement has been disputed and requires review.",
        // Shown as PENDING, as before
        status: SETTLEMENT_STATUS.PENDING,
        ...(state.canEscalate
          ? {
              action: {
                label: "Escalate",
                variant: "premium" as const,
                modal: "escalate" as const,
              },
            }
          : {}),
      };

    case "can-pay":
      return {
        tone: "warning",
        icon: Wallet,
        title: "You have an outstanding balance",
        description: state.hasRecipient
          ? "Submit a settlement request after making your payment."
          : "No manager is available to receive your payment yet. Please contact your mess manager.",
        action: {
          label: "Pay",
          variant: "pay",
          modal: "pay",
          disabled: !state.hasRecipient,
        },
      };

    case "can-mark-paid":
      return {
        tone: "warning",
        icon: HandCoins,
        title: "Mark your payment as paid",
        description:
          "Your settlement is ready. Mark it as paid once you have sent the money.",
        action: { label: "Mark as paid", variant: "pay", modal: "mark-paid" },
      };

    case "waiting-for-payee":
      return {
        tone: "info",
        icon: Clock3,
        title: "Waiting for confirmation",
        description: "Your payment is waiting for the other party to confirm.",
        status: SETTLEMENT_STATUS.AWAITING_CONFIRMATION,
      };

    case "waiting-for-payer":
      return {
        tone: "info",
        icon: Clock3,
        title: "Waiting for payment",
        description:
          "A settlement has been created for you. You can confirm it once the payment is marked as paid.",
        status: SETTLEMENT_STATUS.PENDING,
      };

    case "can-confirm":
      return {
        tone: "success",
        icon: BadgeCheck,
        title: "Payment is waiting for confirmation",
        description: "Confirm that you received the settlement payment.",
        status: SETTLEMENT_STATUS.AWAITING_CONFIRMATION,
        action: {
          label: "Confirm received",
          variant: "premium",
          modal: "confirm",
        },
      };

    case "cancelled":
      return {
        tone: "warning",
        icon: Ban,
        title: "Settlement Cancelled",
        description:
          "This settlement was cancelled. You can create a new payment request.",
        // Shown as PENDING, as before
        status: SETTLEMENT_STATUS.PENDING,
        action:
          profile.summary.status === CALCULATION_STATUS.PAYABLE &&
          state.canNewAttempt
            ? {
                label: "Pay Again",
                variant: "pay",
                modal: "new-attempt",
                disabled: !profile.settlementRecipientId,
              }
            : undefined,
      };

    default:
      return null;
  }
};
