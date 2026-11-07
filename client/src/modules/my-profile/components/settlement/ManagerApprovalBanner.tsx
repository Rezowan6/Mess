import { ShieldCheck } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { SETTLEMENT_STATUS } from "@/shared/constants/settlement.constants";
import { formatTaka } from "@/shared/utils/format.utils";

import type { IMyProfile } from "../../types/myProfile.types";
import { SettlementBanner } from "./SettlementBanner";

type ManagerApproval = NonNullable<IMyProfile["managerApprovalSettlement"]>;

interface Props {
  settlement: ManagerApproval;
  onReview: () => void;
}

const RequesterDetails = ({ settlement }: { settlement: ManagerApproval }) => {
  const { payer, amount } = settlement;

  if (!payer) {
    return (
      <p className="text-xs text-theme-text-muted">
        Manager information is unavailable for this payment request.
      </p>
    );
  }

  const name = payer.name ?? "Unknown Manager";

  return (
    <div className="rounded-theme-lg border border-theme-warning/20 bg-theme-warning/5 p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <MemberAvatar name={name} avatar={payer.avatar} size="sm" />

          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-theme-text-muted">
              Payment requested by
            </p>

            <p className="truncate text-sm font-semibold text-theme-text">
              {name}
            </p>

            {payer.email && (
              <p className="truncate text-xs text-theme-text-muted">
                {payer.email}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0">
          <p className="text-xs text-theme-text-muted">Amount</p>
          <p className="text-base font-bold text-theme-warning">
            {formatTaka(Number(amount))}
          </p>
        </div>
      </div>
    </div>
  );
};

export const ManagerApprovalBanner = ({ settlement, onReview }: Props) => (
  <SettlementBanner
    tone="warning"
    icon={<ShieldCheck />}
    title="Awaiting Admin Approval"
    description="A manager payment request is waiting for your review and approval."
    details={<RequesterDetails settlement={settlement} />}
    status={SETTLEMENT_STATUS.AWAITING_CONFIRMATION}
    action={
      <Button type="button" variant="premium" onClick={onReview}>
        Review and approve
      </Button>
    }
  />
);
