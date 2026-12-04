import { Badge } from "@/shared/components/ui/Badge";
import { formatCurrency } from "@/shared/utils/currency";
import {
  formatStatusLabel,
  getStatusBadgeVariant,
} from "@/shared/utils/status.utils";

import type { ISettlement } from "../../types/settlement.types";
import {
  getDirectionLabel,
  getSettlementPeriod,
} from "../../utils/settlement.details";

interface Props {
  settlement: ISettlement;
}

export const SettlementDetailsHeader = ({ settlement }: Props) => (
  <header className="flex flex-col gap-4 rounded-theme-lg border border-theme-border bg-theme-surface-hover p-5 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <p className="text-xs font-medium text-theme-text-muted">
        Settlement amount
      </p>

      <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-theme-text">
        {formatCurrency(Number(settlement.amount), settlement.currency)}
      </p>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-theme-text-muted">
        <span>{getSettlementPeriod(settlement)}</span>
        <span aria-hidden="true">·</span>
        <span>{getDirectionLabel(settlement)}</span>
        <Badge size="sm" variant="soft-secondary">
          Attempt {settlement.attemptNumber}
        </Badge>
      </p>
    </div>

    <Badge
      className="self-end sm:self-start"
      size="sm"
      variant={getStatusBadgeVariant(settlement.status)}
    >
      {formatStatusLabel(settlement.status)}
    </Badge>
  </header>
);
