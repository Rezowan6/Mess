import { formatCurrency } from "@/shared/utils/currency";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import type { ISettlementSummaryItem } from "../types/settlement.types";

interface Props {
  items: ISettlementSummaryItem[];
}

export const SettlementSummaryCards = ({ items }: Props) => {
  if (!items.length) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={`${item.status}-${item.paymentMethod}`}
          className="rounded-theme-lg border border-theme-border bg-theme-card p-4 shadow-theme-sm"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-theme-text-muted">
            {formatStatusLabel(item.status)} · {item.paymentMethod}
          </p>

          <p className="mt-2 text-xl font-bold text-theme-text">
            {formatCurrency(Number(item.amount), "BDT")}
          </p>

          <p className="mt-1 text-sm text-theme-text-muted">
            {Number(item.count).toLocaleString()} record(s)
          </p>
        </div>
      ))}
    </div>
  );
};
