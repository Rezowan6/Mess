import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock3,
  HandCoins,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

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
import { formatTaka } from "@/shared/utils/format.utils";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";

type ProfileSettlementModal =
  "pay" | "mark-paid" | "confirm" | "admin-approval";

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
  const currentUserId = useAuthStore((store) => store.user?.id);

  const [activeModal, setActiveModal] = useState<ProfileSettlementModal | null>(
    null,
  );

  const { isClosed, isLoading, isStatusKnown } = useMealSessionStatus();

  if (isLoading || !isStatusKnown || !isClosed) {
    return null;
  }

  const state = useMemo(
    () => getProfileSettlementState(profile, currentUserId),
    [profile, currentUserId],
  );
  const managerApprovalSettlement = profile.managerApprovalSettlement;
  console.log(managerApprovalSettlement);
  const adminApprovalSettlementId =
    managerApprovalSettlement?.status === "AWAITING_CONFIRMATION"
      ? managerApprovalSettlement.id
      : null;
  const allowedModalForCurrentState = MODAL_FOR_STATE[state.kind] ?? null;

  const closeModal = () => {
    setActiveModal(null);
  };

  /*
   * Close stale modals after settlement/profile state changes.
   * This intentionally uses useEffect instead of calling setState during render.
   */
  useEffect(() => {
    if (!activeModal) {
      return;
    }

    const isAdminApprovalStillAvailable =
      activeModal === "admin-approval" && Boolean(adminApprovalSettlementId);

    const isCurrentStateModal = activeModal === allowedModalForCurrentState;

    if (!isAdminApprovalStillAvailable && !isCurrentStateModal) {
      setActiveModal(null);
    }
  }, [activeModal, adminApprovalSettlementId, allowedModalForCurrentState]);

  const renderAdminApprovalBanner = () => {
    if (!adminApprovalSettlementId) {
      return null;
    }

    return (
      <SettlementBanner
        tone="warning"
        icon={<ShieldCheck />}
        title="Awaiting Admin Approval"
        description="A manager payment request is waiting for your review and approval."
        details={
          profile.managerApprovalSettlement?.payer ? (
            <div className="rounded-theme-lg border border-theme-warning/20 bg-theme-warning/5 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <MemberAvatar
                    name={
                      profile.managerApprovalSettlement?.payer.name ??
                      "Unknown Manager"
                    }
                    avatar={profile.managerApprovalSettlement?.payer.avatar}
                    size="sm"
                  />

                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-theme-text-muted">
                      Payment requested by
                    </p>

                    <p className="truncate text-sm font-semibold text-theme-text">
                      {profile.managerApprovalSettlement?.payer.name ??
                        "Unknown Manager"}
                    </p>

                    <p className="truncate text-xs text-theme-text-muted">
                      {profile.managerApprovalSettlement?.payer.email!}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <p className="text-xs text-theme-text-muted">Amount</p>
                  <p className="text-base font-bold text-theme-warning">
                    {formatTaka(profile.managerApprovalSettlement?.amount!)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-theme-text-muted">
              Manager information is unavailable for this payment request.
            </p>
          )
        }
        status="AWAITING_CONFIRMATION"
        action={
          <Button
            type="button"
            variant="premium"
            onClick={() => setActiveModal("admin-approval")}
          >
            Review and approve
          </Button>
        }
      />
    );
  };

  const renderSettlementBanner = () => {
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
            status="PENDING"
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
      <div className="space-y-4">
        {renderAdminApprovalBanner()}
        {renderSettlementBanner()}
      </div>

      {state.kind === "can-pay" && (
        <MemberSettlementRequestModal
          isOpen={activeModal === "pay"}
          onClose={closeModal}
          profile={profile}
        />
      )}

      {(state.kind === "can-mark-paid" || state.kind === "can-confirm") && (
        <SettlementConfirmationActionModal
          key={`${state.kind}-${state.settlementId}`}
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

      {adminApprovalSettlementId && (
        <SettlementConfirmationActionModal
          key={`admin-approval-${adminApprovalSettlementId}`}
          isOpen={activeModal === "admin-approval"}
          initialAction="approve-manager-payment"
          initialSettlementId={adminApprovalSettlementId}
          allowedActions={["approve-manager-payment"]}
          onClose={closeModal}
          onSuccess={closeModal}
        />
      )}
    </>
  );
};
