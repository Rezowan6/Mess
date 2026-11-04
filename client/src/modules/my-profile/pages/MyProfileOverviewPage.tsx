import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Button } from "@/shared/components/ui/Button";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useState } from "react";
import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";
import { MyProfileFinancialSummary } from "../components/MyProfileFinancialSummary";
import { MyProfileMealBreakdown } from "../components/MyProfileMealBreakdown";
import { MyProfileRecentDeposits } from "../components/MyProfileRecentDeposits";
import { MyProfileOverviewSkeleton } from "../components/skeleton/MyProfileOverviewSkeleton";
import { MY_PROFILE_MESSAGES } from "../configs/myProfile.messages";
import { useMyProfile } from "../hooks/useMyProfile";
import { MemberSettlementRequestModal } from "@/modules/settlement/components/MemberSettlementRequestModal";
import { CheckCircle2 } from "lucide-react";

export const MyProfileOverviewPage = () => {
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const currentUserId = useAuthStore((state) => state.user?.id);
  const { data, isPending, isError, refetch } = useMyProfile();

  const profile = data?.data;

  if (isPending) {
    return <MyProfileOverviewSkeleton />;
  }

  // Show the error only when there is no cached data to display
  if (isError && !data) {
    const { title, description } = MY_PROFILE_MESSAGES.error;
    return (
      <ErrorState
        title={title}
        description={description}
        onRetry={() => refetch()}
      />
    );
  }

  if (!profile) {
    const { title, description } = MY_PROFILE_MESSAGES.empty;

    return <EmptyState title={title} description={description} />;
  }

  const canPay =
    profile.summary.status === "Payable" && profile.settlement === null;

  const receiveSettlementId =
    profile.summary.status === "Received" &&
    profile.settlement !== null &&
    profile.settlement.status === "AWAITING_CONFIRMATION" &&
    currentUserId !== undefined &&
    Number(profile.settlement.payeeId) === Number(currentUserId)
      ? profile.settlement.id
      : null;

  return (
    <div className="space-y-6">
      {profile.settlement?.status === "COMPLETED" && (
        <div className="flex flex-col gap-3 rounded-theme-xl border border-theme-success/20 bg-theme-success-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-theme-success/10">
              <CheckCircle2 className="h-6 w-6 text-theme-success" />
            </div>

            <div>
              <p className="font-semibold text-theme-text">Payment Verified</p>
              <p className="text-sm text-theme-text-muted">
                Your settlement has been successfully completed.
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-theme-success/10 px-3 py-1.5 text-sm font-semibold text-theme-success">
            <CheckCircle2 className="h-4 w-4" />
            Verified
          </span>
        </div>
      )}
      {canPay && (
        <div className="flex flex-col gap-3 rounded-theme-xl border border-theme-warning/20 bg-theme-warning-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-theme-text">
              You have an outstanding balance
            </p>
            <p className="text-sm text-theme-text-muted">
              Submit a settlement request after making your payment.
            </p>
          </div>
          <Button
            type="button"
            variant="pay"
            onClick={() => setIsSettlementModalOpen(true)}
            disabled={!profile.settlementRecipientId}
          >
            Pay
          </Button>
        </div>
      )}

      {receiveSettlementId && (
        <div className="flex flex-col gap-3 rounded-theme-xl border border-theme-success/20 bg-theme-success-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-theme-text">
              Payment is waiting for confirmation
            </p>
            <p className="text-sm text-theme-text-muted">
              Confirm that you received the settlement payment.
            </p>
          </div>
          <Button
            type="button"
            variant="premium"
            onClick={() => setIsConfirmationModalOpen(true)}
          >
            Confirm received
          </Button>
        </div>
      )}

      <MyProfileFinancialSummary summary={profile.summary} />

      <div className="grid gap-6 lg:grid-cols-2">
        <MyProfileMealBreakdown summary={profile.mealSummary} />

        <MyProfileRecentDeposits deposits={profile.deposits} />
      </div>

      <MemberSettlementRequestModal
        isOpen={isSettlementModalOpen && canPay}
        onClose={() => setIsSettlementModalOpen(false)}
        profile={profile}
      />

      <SettlementConfirmationActionModal
        isOpen={isConfirmationModalOpen && Boolean(receiveSettlementId)}
        initialAction="confirm-received"
        initialSettlementId={receiveSettlementId}
        onClose={() => setIsConfirmationModalOpen(false)}
        onSuccess={() => setIsConfirmationModalOpen(false)}
      />
    </div>
  );
};
