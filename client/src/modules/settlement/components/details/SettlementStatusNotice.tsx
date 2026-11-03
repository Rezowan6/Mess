import { cn } from "@/shared/utils/cn";

import { TONE_STYLES } from "../../configs/settlementDetails.tone";
import type { ISettlement } from "../../types/settlement.types";
import { getStatusNotice } from "../../utils/settlement.details";

interface Props {
  settlement: ISettlement;
}

export const SettlementStatusNotice = ({ settlement }: Props) => {
  const notice = getStatusNotice(settlement);
  const { box, icon: iconClass, Icon } = TONE_STYLES[notice.tone];

  return (
    <div
      role="status"
      className={cn("flex items-start gap-3 rounded-theme-lg border p-4", box)}
    >
      <Icon
        size={20}
        aria-hidden="true"
        className={cn("mt-0.5 shrink-0", iconClass)}
      />

      <div className="min-w-0">
        <p className="text-sm font-semibold text-theme-text">{notice.title}</p>

        <p className="mt-0.5 wrap-break-word text-sm leading-5 text-theme-text-muted">
          {notice.description}
        </p>
      </div>
    </div>
  );
};
