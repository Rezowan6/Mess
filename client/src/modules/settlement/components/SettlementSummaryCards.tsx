import { formatCurrency } from "@/shared/utils/currency";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import {
  SETTLEMENT_STATUSES,
  type ISettlementSummary,
} from "../types/settlement.types";

interface Props {
  summary?: ISettlementSummary;
}

const Card = ({
  title,
  amount,
  count,
}: {
  title: string;
  amount: string;
  count: number;
}) => (
  <div className="rounded-theme-lg border border-theme-border bg-theme-card p-4 shadow-theme-sm">
    <p className="text-xs font-medium uppercase tracking-wide text-theme-text-muted">
      {title}
    </p>

    <p className="mt-2 text-xl font-bold text-theme-text">
      {formatCurrency(Number(amount), "BDT")}
    </p>

    <p className="mt-1 text-sm text-theme-text-muted">
      {count.toLocaleString()} record(s)
    </p>
  </div>
);

export const SettlementSummaryCards = ({ summary }: Props) => {
  if (!summary || summary.totalCount === 0) return null;

  const statuses = SETTLEMENT_STATUSES.filter(
    (status) => summary.statusTotals[status].count > 0,
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        title="All settlements"
        amount={summary.totalAmount}
        count={summary.totalCount}
      />

      {statuses.map((status) => (
        <Card
          key={status}
          title={formatStatusLabel(status)}
          amount={summary.statusTotals[status].amount}
          count={summary.statusTotals[status].count}
        />
      ))}
    </div>
  );
};
