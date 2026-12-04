import {
  CALCULATION_STATUS,
  SETTLEMENT_STATUS,
} from "@/shared/constants/settlement.constants";

import type { IMyProfile } from "../types/myProfile.types";
import type { SettlementConfirmationActionType } from "@/modules/settlement-confirmation/types/settlementConfirmation.types";

export type ProfileSettlementState =
  | { kind: "none" }
  | { kind: "completed" }
  | {
      kind: "disputed";
      settlementId: string;
      canEscalate: boolean;
      canResolve: boolean;
    }
  | {
      kind: "cancelled";
      settlementId: string;
      canNewAttempt: boolean;
    }
  | { kind: "can-pay"; hasRecipient: boolean }
  | {
      kind: "can-mark-paid";
      settlementId: string;
      confirmationActions: readonly SettlementConfirmationActionType[];
    }
  | { kind: "waiting-for-payee" }
  | {
      kind: "can-confirm";
      settlementId: string;
      confirmationActions: readonly SettlementConfirmationActionType[];
    }
  | { kind: "waiting-for-payer" };

export const getProfileSettlementState = (
  profile: IMyProfile,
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

  const actions = settlement.allowedActions ?? [];
  const includes = (action: (typeof actions)[number]) =>
    actions.includes(action);

  const mappedConfirmationActions: readonly SettlementConfirmationActionType[] =
    [
      ...(includes("MARK_PAID") ? (["mark-paid"] as const) : []),
      ...(includes("CONFIRM_RECEIVED")
        ? (["confirm-received"] as const)
        : []),
      ...(includes("REJECT") ? (["reject"] as const) : []),
      ...(includes("DISPUTE") ? (["dispute"] as const) : []),
      ...(includes("ADMIN_APPROVE")
        ? (["approve-manager-payment"] as const)
        : []),
    ];

  switch (settlement.status) {
    case SETTLEMENT_STATUS.COMPLETED:
      return { kind: "completed" };

    case SETTLEMENT_STATUS.PENDING:
      if (includes("MARK_PAID")) {
        return {
          kind: "can-mark-paid",
          settlementId: settlement.id,
          confirmationActions: mappedConfirmationActions,
        };
      }
      return { kind: "waiting-for-payer" };

    case SETTLEMENT_STATUS.DISPUTED:
      return {
        kind: "disputed",
        settlementId: settlement.id,
        canEscalate: includes("ESCALATE_DISPUTE"),
        canResolve: includes("RESOLVE_DISPUTE"),
      };

    case SETTLEMENT_STATUS.CANCELLED:
      return {
        kind: "cancelled",
        settlementId: settlement.id,
        canNewAttempt: includes("NEW_ATTEMPT"),
      };

    case SETTLEMENT_STATUS.AWAITING_CONFIRMATION:
      if (
        includes("CONFIRM_RECEIVED") ||
        includes("ADMIN_APPROVE")
      ) {
        const canConfirm =
          mappedConfirmationActions.filter(
            (action) =>
              action === "confirm-received" ||
              action === "approve-manager-payment",
          );
        return {
          kind: "can-confirm",
          settlementId: settlement.id,
          confirmationActions: canConfirm,
        };
      }
      return { kind: "waiting-for-payee" };

    default:
      return { kind: "none" };
  }
};
