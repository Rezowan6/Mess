import { useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Modal } from "@/shared/components/ui/Modal";
import { Select } from "@/shared/components/ui/Select";
import { useAuthStore } from "@/modules/auth/store/auth.store";

import { SETTLEMENT_PAYMENT_METHOD_OPTIONS } from "@/modules/settlement/schemas/settlement.schema";
import { useCreateSelfServiceSettlementFromCalculation } from "@/modules/settlement/hooks/useCreateSettlement";
import { useSubmitSettlementConfirmationAction } from "@/modules/settlement-confirmation/hooks/useSubmitSettlementConfirmationAction";
import type { IMyProfile } from "@/modules/my-profile/types/myProfile.types";
import { createSettlementIdempotencyKey } from "@/modules/settlement/utils/settlement.idempotency";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  profile: IMyProfile;
}

export const MemberSettlementRequestModal = ({
  isOpen,
  onClose,
  profile,
}: Props) => {
  const userId = useAuthStore((state) => state.user?.id);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const createMutation = useCreateSelfServiceSettlementFromCalculation();
  const confirmationMutation = useSubmitSettlementConfirmationAction();

  const recipientId = profile.settlementRecipientId;
  const isPending = createMutation.isPending || confirmationMutation.isPending;

  const submit = () => {
    if (!userId || !recipientId) return;

    createMutation.mutate(
      {
        memberId: userId,
        payerId: userId,
        payeeId: recipientId,
        idempotencyKey: createSettlementIdempotencyKey("self-service"), // todo: ai ta bujinai koi add korbo pore solve korbo ai line ta
        paymentMethod: paymentMethod as
          "CASH" | "BKASH" | "NAGAD" | "ROCKET" | "BANK" | "OTHER",
        note: "Settlement request submitted from My Profile.",
      },
      {
        onSuccess: (response) => {
          confirmationMutation.mutate(
            {
              settlementId: response.data.id,
              action: "mark-paid",
              payload: { note: "Payment marked paid from My Profile." },
            },
            { onSuccess: onClose },
          );
        },
      },
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settle outstanding balance"
      size="md"
    >
      <div className="space-y-5">
        <div className="rounded-theme-lg border border-theme-warning/20 bg-theme-warning-soft p-4">
          <p className="text-sm text-theme-text-muted">Amount to pay</p>
          <p className="mt-1 text-2xl font-bold text-theme-danger/80">
            BDT {Math.abs(profile.summary.balance).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-theme-text-muted">
            The server re-checks this amount against the current monthly
            calculation before creating the settlement.
          </p>
        </div>

        <Input
          label="Manager recipient ID"
          readOnly
          value={recipientId ?? "Unavailable"}
        />
        <Select
          label="Payment method"
          options={[...SETTLEMENT_PAYMENT_METHOD_OPTIONS]}
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.target.value)}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="error"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={submit}
            disabled={isPending || !recipientId}
          >
            {isPending ? "Submitting…" : "Submit and mark paid"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
