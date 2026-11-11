import type { ToneName } from "@/shared/constants/tone.constants";

import type { ISettlementConfirmationRecord } from "../types/settlementConfirmation.types";

export interface HistoryNotice {
  tone: ToneName;
  title: string;
  description: string;
}

// The newest record tells what is happening with the settlement right now
export const getHistoryNotice = (
  latest: ISettlementConfirmationRecord,
): HistoryNotice => {
  const actor = latest.user?.name ?? "Someone";
  const reason = latest.note ? ` Reason: ${latest.note}` : "";

  switch (latest.action) {
    case "MARKED_PAID":
      return {
        tone: "info",
        title: "Waiting for confirmation",
        description: `${actor} marked the payment as paid. The other party needs to confirm that the money was received.`,
      };

    case "CONFIRMED_RECEIVED":
      return {
        tone: "success",
        title: "Payment confirmed",
        description: `${actor} confirmed that the payment was received.`,
      };

    case "ADMIN_APPROVED":
      return {
        tone: "success",
        title: "Approved by admin",
        description: `${actor} approved this payment.`,
      };

    case "REJECTED":
      return {
        tone: "danger",
        title: "Payment rejected",
        description: `${actor} rejected this payment.${reason}`,
      };

    case "DISPUTED":
      return {
        tone: "danger",
        title: "Settlement disputed",
        description: `${actor} reported a problem with this settlement.${reason}`,
      };

    default:
      return {
        tone: "info",
        title: "Activity recorded",
        description: `${actor} took an action on this settlement.`,
      };
  }
};
