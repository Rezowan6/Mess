import { useMemo } from "react";

import { useMySettlements } from "@/modules/settlement/hooks/useMySettlements";
import { SETTLEMENT_STATUS } from "@/shared/constants/settlement.constants";

import {
  MODAL_FOR_STATE,
  type ProfileSettlementModal,
} from "../../configs/myProfile.settlement.config";
import { getSettlementBannerConfig } from "../../configs/myProfile.settlementBanner";
import { useSettlementModal } from "../../hooks/useSettlementModal";
import type { IMyProfile } from "../../types/myProfile.types";
import { getProfileSettlementState } from "../../utils/myProfile.settlement";
import { ManagerApprovalBanner } from "./ManagerApprovalBanner";
import { SettlementModals } from "./SettlementModals";
import { SettlementStateBanner } from "./SettlementStateBanner";

interface Props {
  profile: IMyProfile;
}

export const MyProfileSettlementContent = ({ profile }: Props) => {
  const mySettlements = useMySettlements();

  const authoritativeProfile = useMemo(() => {
    const records = mySettlements.data?.data ?? [];

    const settlement =
      profile.settlement &&
      records.find((record) => String(record.id) === String(profile.settlement?.id));
    const managerApproval =
      profile.managerApprovalSettlement &&
      records.find(
        (record) =>
          String(record.id) ===
          String(profile.managerApprovalSettlement?.id),
      );

    return {
      ...profile,
      settlement: profile.settlement
        ? {
            ...profile.settlement,
            ...(settlement && {
              status: settlement.status,
              allowedActions: settlement.allowedActions ?? [],
              attemptNumber: settlement.attemptNumber,
              previousAttemptId: settlement.previousAttemptId,
              rootSettlementId: settlement.rootSettlementId,
              resolutionType: settlement.resolutionType,
              paymentProviderSnapshot: settlement.paymentProviderSnapshot,
              accountLast4: settlement.accountLast4,
            }),
          }
        : null,
      managerApprovalSettlement: profile.managerApprovalSettlement
        ? {
            ...profile.managerApprovalSettlement,
            ...(managerApproval && {
              status: managerApproval.status,
              allowedActions: managerApproval.allowedActions ?? [],
              attemptNumber: managerApproval.attemptNumber,
              previousAttemptId: managerApproval.previousAttemptId,
              rootSettlementId: managerApproval.rootSettlementId,
              resolutionType: managerApproval.resolutionType,
              paymentProviderSnapshot: managerApproval.paymentProviderSnapshot,
              accountLast4: managerApproval.accountLast4,
            }),
          }
        : null,
    } satisfies IMyProfile;
  }, [mySettlements.data, profile]);

  const state = useMemo(
    () => getProfileSettlementState(authoritativeProfile),
    [authoritativeProfile],
  );

  const bannerConfig = getSettlementBannerConfig(state, authoritativeProfile);

  // A manager payment request counts only while it waits for this member
  const approval = authoritativeProfile.managerApprovalSettlement;
  const pendingApproval =
    approval?.status === SETTLEMENT_STATUS.AWAITING_CONFIRMATION &&
    approval.allowedActions.includes("ADMIN_APPROVE")
      ? approval
      : null;

  const stateModal = MODAL_FOR_STATE[state.kind];

  const allowedModals: ProfileSettlementModal[] = [
    ...(stateModal &&
    !(state.kind === "cancelled" && !state.canNewAttempt)
      ? [stateModal]
      : []),
    ...(state.kind === "disputed" && state.canEscalate
      ? (["escalate"] as const)
      : []),
    ...(pendingApproval ? (["admin-approval"] as const) : []),
  ];

  const { activeModal, open, close } = useSettlementModal(allowedModals);

  return (
    <>
      {(pendingApproval || bannerConfig) && (
        <div className="space-y-4">
          {pendingApproval && (
            <ManagerApprovalBanner
              settlement={pendingApproval}
              onReview={() => open("admin-approval")}
            />
          )}

          {bannerConfig && (
            <SettlementStateBanner config={bannerConfig} onAction={open} />
          )}
        </div>
      )}

      <SettlementModals
        profile={profile}
        state={state}
        approvalId={pendingApproval?.id ?? null}
        activeModal={activeModal}
        onClose={close}
      />
    </>
  );
};
