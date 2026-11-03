import { ArrowDown, ArrowRight } from "lucide-react";

import { cn } from "@/shared/utils/cn";

import type { ISettlement } from "../../types/settlement.types";
import {
  formatSignedAmount,
  getBalanceLabel,
} from "../../utils/settlement.details";

interface BalanceBoxProps {
  label: string;
  value: number;
  currency: string;
}

const BalanceBox = ({ label, value, currency }: BalanceBoxProps) => (
  <div className="rounded-theme-lg border border-theme-border bg-theme-surface p-3.5">
    <p className="text-xs text-theme-text-muted">{label}</p>

    <p
      className={cn(
        "mt-1 text-xl font-bold tabular-nums",
        value < 0 && "text-theme-danger",
        value > 0 && "text-theme-success",
        value === 0 && "text-theme-text",
      )}
    >
      {formatSignedAmount(value, currency)}
    </p>

    <p className="mt-0.5 text-xs text-theme-text-muted">
      {getBalanceLabel(value)}
    </p>
  </div>
);

interface Props {
  settlement: ISettlement;
}

export const SettlementBalanceChange = ({ settlement }: Props) => {
  const isCompleted = settlement.status.toUpperCase() === "COMPLETED";
  const memberName = settlement.member?.name ?? `User #${settlement.memberId}`;

  return (
    <div className="space-y-2">
      <p className="text-xs text-theme-text-muted">
        {memberName}&apos;s monthly balance
      </p>

      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
        <BalanceBox
          label="Before settlement"
          value={Number(settlement.balanceBefore)}
          currency={settlement.currency}
        />

        <span
          aria-hidden="true"
          className="flex justify-center text-theme-text-muted"
        >
          <ArrowDown size={18} className="sm:hidden" />
          <ArrowRight size={18} className="hidden sm:block" />
        </span>

        <BalanceBox
          label={isCompleted ? "After settlement" : "After (once completed)"}
          value={Number(settlement.balanceAfter)}
          currency={settlement.currency}
        />
      </div>
    </div>
  );
};
