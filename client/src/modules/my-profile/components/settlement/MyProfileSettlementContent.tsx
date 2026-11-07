import { useMemo } from "react";

import { useAuthStore } from "@/modules/auth/store/auth.store";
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
  const currentUserId = useAuthStore((store) => store.user?.id);

  const state = useMemo(
    () => getProfileSettlementState(profile, currentUserId),
    [profile, currentUserId],
  );

  const bannerConfig = getSettlementBannerConfig(state, profile);

  // A manager payment request counts only while it waits for this member
  const approval = profile.managerApprovalSettlement;
  const pendingApproval =
    approval?.status === SETTLEMENT_STATUS.AWAITING_CONFIRMATION
      ? approval
      : null;

  const stateModal = MODAL_FOR_STATE[state.kind];

  const allowedModals: ProfileSettlementModal[] = [
    ...(stateModal ? [stateModal] : []),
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
