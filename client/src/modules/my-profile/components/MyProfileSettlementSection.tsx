import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock3,
  HandCoins,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

import { useAuthStore } from "@/modules/auth/store/auth.store";
import { MemberSettlementRequestModal } from "@/modules/settlement/components/MemberSettlementRequestModal";
import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";
import { Button } from "@/shared/components/ui/Button";
import {
  CALCULATION_STATUS,
  CONFIRMATION_ACTION,
} from "@/shared/constants/settlement.constants";

import type { IMyProfile } from "../types/myProfile.types";
import {
  getProfileSettlementState,
  type ProfileSettlementState,
} from "../utils/myProfile.settlement";
import { SettlementBanner } from "./settlement/SettlementBanner";

type ProfileSettlementModal = "pay" | "mark-paid" | "confirm";

// Which modal each state is allowed to open
const MODAL_FOR_STATE: Partial<
  Record<ProfileSettlementState["kind"], ProfileSettlementModal>
> = {
  "can-pay": "pay",
  "can-mark-paid": "mark-paid",
  "can-confirm": "confirm",
};

interface Props {
  profile: IMyProfile;
}

export const MyProfileSettlementSection = ({ profile }: Props) => {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [activeModal, setActiveModal] = useState<ProfileSettlementModal | null>(
    null,
  );

  const state = useMemo(
    () => getProfileSettlementState(profile, currentUserId),
    [profile, currentUserId],
  );

  // When the state no longer allows the open modal (for example right after a
  // successful payment), close it. Otherwise it could pop open again later.
  if (activeModal && activeModal !== MODAL_FOR_STATE[state.kind]) {
    setActiveModal(null);
  }

  const closeModal = () => setActiveModal(null);

  const renderBanner = () => {
    switch (state.kind) {
      case "completed":
        return (
          <SettlementBanner
            tone="success"
            icon={<CheckCircle2 />}
            title="Payment Verified"
            description="Your settlement has been successfully completed."
            status="COMPLETED"
          />
        );

      case "disputed":
        return (
          <SettlementBanner
            tone="warning"
            icon={<CircleAlert />}
            title="Settlement Disputed"
            description="This settlement has been disputed and requires review."
            status="PENDING"
          />
        );

      case "can-pay":
        return (
          <SettlementBanner
            tone="warning"
            icon={<Wallet />}
            title="You have an outstanding balance"
            description={
              state.hasRecipient
                ? "Submit a settlement request after making your payment."
                : "No manager is available to receive your payment yet. Please contact your mess manager."
            }
            action={
              <Button
                type="button"
                variant="pay"
                disabled={!state.hasRecipient}
                onClick={() => setActiveModal("pay")}
              >
                Pay
              </Button>
            }
          />
        );

      case "can-mark-paid":
        return (
          <SettlementBanner
            tone="warning"
            icon={<HandCoins />}
            title="Mark your payment as paid"
            description="Your settlement is ready. Mark it as paid once you have sent the money."
            action={
              <Button
                type="button"
                variant="pay"
                onClick={() => setActiveModal("mark-paid")}
              >
                Mark as paid
              </Button>
            }
          />
        );

      case "waiting-for-payee":
        return (
          <SettlementBanner
            tone="info"
            icon={<Clock3 />}
            title="Waiting for confirmation"
            description="Your payment is waiting for the other party to confirm."
            status="AWAITING_CONFIRMATION"
          />
        );

      case "waiting-for-payer":
        return (
          <SettlementBanner
            tone="info"
            icon={<Clock3 />}
            title="Waiting for payment"
            description="A settlement has been created for you. You can confirm it once the payment is marked as paid."
          />
        );

      case "can-confirm":
        return (
          <SettlementBanner
            tone="success"
            icon={<BadgeCheck />}
            title="Payment is waiting for confirmation"
            description="Confirm that you received the settlement payment."
            status="AWAITING_CONFIRMATION"
            action={
              <Button
                type="button"
                variant="premium"
                onClick={() => setActiveModal("confirm")}
              >
                Confirm received
              </Button>
            }
          />
        );

      case "cancelled":
        return (
          <SettlementBanner
            tone="warning"
            icon={<Ban />}
            title="Settlement Cancelled"
            description="This settlement was cancelled. You can create a new payment request."
            status="PENDING"
            action={
              state.kind === "cancelled" &&
              profile.summary.status === CALCULATION_STATUS.PAYABLE ? (
                <Button
                  type="button"
                  variant="pay"
                  onClick={() => setActiveModal("pay")}
                >
                  Pay Again
                </Button>
              ) : undefined
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      {renderBanner()}

      {state.kind === "can-pay" && (
        <MemberSettlementRequestModal
          isOpen={activeModal === "pay"}
          onClose={closeModal}
          profile={profile}
        />
      )}

      {(state.kind === "can-mark-paid" || state.kind === "can-confirm") && (
        <SettlementConfirmationActionModal
          isOpen={activeModal === MODAL_FOR_STATE[state.kind]}
          initialAction={
            state.kind === "can-confirm"
              ? CONFIRMATION_ACTION.CONFIRM_RECEIVED
              : CONFIRMATION_ACTION.MARK_PAID
          }
          initialSettlementId={state.settlementId}
          onClose={closeModal}
          onSuccess={closeModal}
        />
      )}
    </>
  );
};
