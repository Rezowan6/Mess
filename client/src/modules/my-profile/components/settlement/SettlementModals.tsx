import { MemberSettlementRequestModal } from "@/modules/settlement/components/MemberSettlementRequestModal";
import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";
import { CONFIRMATION_ACTION } from "@/shared/constants/settlement.constants";

import {
  MODAL_FOR_STATE,
  type ProfileSettlementModal,
} from "../../configs/myProfile.settlement.config";
import type { IMyProfile } from "../../types/myProfile.types";
import type { ProfileSettlementState } from "../../utils/myProfile.settlement";

interface Props {
  profile: IMyProfile;
  state: ProfileSettlementState;
  /** The manager payment that is waiting for this member's approval, if any */
  approvalId: string | null;
  activeModal: ProfileSettlementModal | null;
  onClose: () => void;
}

export const SettlementModals = ({
  profile,
  state,
  approvalId,
  activeModal,
  onClose,
}: Props) => (
  <>
    {(state.kind === "can-pay" || state.kind === "cancelled") && (
      <MemberSettlementRequestModal
        isOpen={activeModal === "pay"}
        onClose={onClose}
        profile={profile}
      />
    )}

    {(state.kind === "can-mark-paid" || state.kind === "can-confirm") && (
      <SettlementConfirmationActionModal
        // A new key gives a fresh form for every settlement and every action
        key={`${state.kind}-${state.settlementId}`}
        isOpen={activeModal === MODAL_FOR_STATE[state.kind]}
        initialAction={
          state.kind === "can-confirm"
            ? CONFIRMATION_ACTION.CONFIRM_RECEIVED
            : CONFIRMATION_ACTION.MARK_PAID
        }
        initialSettlementId={state.settlementId}
        allowedActions={state.confirmationActions}
        onClose={onClose}
        onSuccess={onClose}
      />
    )}

    {approvalId && (
      <SettlementConfirmationActionModal
        key={`admin-approval-${approvalId}`}
        isOpen={activeModal === "admin-approval"}
        initialAction={CONFIRMATION_ACTION.APPROVE_MANAGER_PAYMENT}
        initialSettlementId={approvalId}
        allowedActions={[CONFIRMATION_ACTION.APPROVE_MANAGER_PAYMENT]}
        onClose={onClose}
        onSuccess={onClose}
      />
    )}
  </>
);
