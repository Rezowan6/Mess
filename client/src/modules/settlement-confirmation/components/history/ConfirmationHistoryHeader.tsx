import { Badge } from "@/shared/components/ui/Badge";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlementConfirmationRecord } from "../../types/settlementConfirmation.types";
import { formatTaka } from "@/shared/utils/format.utils";
import {
  formatSettlementConfirmationAction,
  getSettlementConfirmationActionVariant,
} from "../../utils/settlementConfirmation.utils";

interface Props {
  latest: ISettlementConfirmationRecord;
  count: number;
}

export const ConfirmationHistoryHeader = ({ latest, count }: Props) => (
  <header className="flex flex-col gap-4 rounded-theme-lg border border-theme-border bg-theme-surface-hover p-5 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <p className="text-xs font-medium text-theme-text-muted">
        Confirmation history
      </p>

      <p className="mt-1 text-2xl font-bold tracking-tight text-theme-text">
        Settlement #{latest.settlementId}
      </p>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-theme-text-muted">
        <span>
          {count} {count === 1 ? "record" : "records"}
        </span>
        <span aria-hidden="true">·</span>
        <span>Last activity {formatDateTime(latest.createdAt)}</span>
      </p>
      {latest.settlement && (
        <p className="mt-2 text-xs text-theme-text-muted">
          Attempt {latest.settlement.attemptNumber} ·{" "}
          {formatTaka(Number(latest.settlement.amount))} ·{" "}
          {latest.settlement.status}
        </p>
      )}
    </div>

    <Badge
      size="sm"
      className="self-end sm:self-start"
      variant={getSettlementConfirmationActionVariant(latest.action)}
    >
      {formatSettlementConfirmationAction(latest.action)}
    </Badge>
  </header>
);
