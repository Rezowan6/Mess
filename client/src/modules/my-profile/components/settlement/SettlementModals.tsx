import { MemberSettlementRequestModal } from "@/modules/settlement/components/MemberSettlementRequestModal";
import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";
import { CONFIRMATION_ACTION } from "@/shared/constants/settlement.constants";

import {
  MODAL_FOR_STATE,
  type ProfileSettlementModal,
} from "../../configs/myProfile.settlement.config";
import type { IMyProfile } from "../../types/myProfile.types";
import type { ProfileSettlementState } from "../../utils/myProfile.settlement";
import { Modal } from "@/shared/components/ui/Modal";
import { Textarea } from "@/shared/components/ui/Textarea";
import { Button } from "@/shared/components/ui/Button";
import { useState, type FormEvent } from "react";
import { useEscalateSettlementDispute } from "@/modules/settlement/hooks/useEscalateSettlementDispute";

interface Props {
  profile: IMyProfile;
  state: ProfileSettlementState;
  /** The manager payment that is waiting for this member's approval, if any */
  approvalId: string | null;
  activeModal: ProfileSettlementModal | null;
  onClose: () => void;
}

const DisputeEscalationModal = ({
  settlementId,
  isOpen,
  onClose,
}: {
  settlementId: string;
  isOpen: boolean;
  onClose: () => void;
}) => {
  const [reason, setReason] = useState("");
  const mutation = useEscalateSettlementDispute();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedReason = reason.trim();
    if (!normalizedReason) return;
    mutation.mutate(
      { id: settlementId, reason: normalizedReason },
      {
        onSuccess: () => {
          setReason("");
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Escalate Settlement #${settlementId}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Textarea
          label="Escalation reason"
          rows={4}
          maxLength={2000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Explain why this disputed settlement needs escalation..."
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="error" onClick={onClose}>
            Close
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={mutation.isPending}
            disabled={!reason.trim() || mutation.isPending}
          >
            Escalate Dispute
          </Button>
        </div>
      </form>
    </Modal>
  );
};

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

    {state.kind === "disputed" && state.canEscalate && (
      <DisputeEscalationModal
        settlementId={state.settlementId}
        isOpen={activeModal === "escalate"}
        onClose={onClose}
      />
    )}
  </>
);
