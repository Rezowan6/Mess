import {
  CALCULATION_STATUS,
  SETTLEMENT_STATUS,
} from "@/shared/constants/settlement.constants";

import type { IMyProfile } from "../types/myProfile.types";

export type ProfileSettlementState =
  | { kind: "none" }
  | { kind: "completed" }
  | { kind: "disputed" }
  | { kind: "cancelled" }
  | { kind: "can-pay"; hasRecipient: boolean }
  | { kind: "can-mark-paid"; settlementId: string }
  | { kind: "waiting-for-payee" }
  | { kind: "can-confirm"; settlementId: string }
  | { kind: "waiting-for-payer" };

type UserId = number | string | null | undefined;

// The id can arrive as a number or a string, so both sides are turned into numbers
const isSameUser = (a: UserId, b: UserId): boolean =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? Number(a) === Number(b)
    : false;

// One place decides what the member sees. The rules follow the settlement itself:
// who the payer is, who the payee is, and where the settlement is in the flow.
export const getProfileSettlementState = (
  profile: IMyProfile,
  currentUserId: UserId,
): ProfileSettlementState => {
  const { settlement, summary } = profile;

  if (!settlement) {
    return summary.status === CALCULATION_STATUS.PAYABLE
      ? {
          kind: "can-pay",
          hasRecipient: Boolean(profile.settlementRecipientId),
        }
      : { kind: "none" };
  }

  const isPayer = isSameUser(settlement.payerId, currentUserId);
  const isPayee = isSameUser(settlement.payeeId, currentUserId);

  switch (settlement.status) {
    case SETTLEMENT_STATUS.COMPLETED:
      return { kind: "completed" };

    case SETTLEMENT_STATUS.PENDING:
      if (isPayer) {
        return { kind: "can-mark-paid", settlementId: settlement.id };
      }

      return isPayee ? { kind: "waiting-for-payer" } : { kind: "none" };

    case SETTLEMENT_STATUS.DISPUTED:
      return { kind: "disputed" };

    case SETTLEMENT_STATUS.CANCELLED:
      return { kind: "cancelled" };

    case SETTLEMENT_STATUS.AWAITING_CONFIRMATION:
      if (isPayee) {
        return { kind: "can-confirm", settlementId: settlement.id };
      }

      return isPayer ? { kind: "waiting-for-payee" } : { kind: "none" };

    default:
      return { kind: "none" };
  }
};
