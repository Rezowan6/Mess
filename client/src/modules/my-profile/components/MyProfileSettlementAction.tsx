import { useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { formatTaka } from "@/shared/utils/format.utils";

import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";

import type {
  IMealCalculationSummary,
  IMyProfileSettlement,
} from "../types/myProfile.types";

import type { SettlementConfirmationActionType } from "@/modules/settlement-confirmation/types/settlementConfirmation.types";

interface Props {
  memberId: number;
  summary: IMealCalculationSummary;
  settlement: IMyProfileSettlement | null;
}

type ProfileAction = Extract<
  SettlementConfirmationActionType,
  "mark-paid" | "confirm-received"
>;

export const MyProfileSettlementAction = ({
  memberId,
  summary,
  settlement,
}: Props) => {
  const [action, setAction] = useState<ProfileAction | null>(null);

  const canPay =
    summary.status === "Payable" &&
    summary.balance < 0 &&
    settlement?.status === "PENDING" &&
    settlement.payerId === memberId;

  const canReceive =
    summary.status === "Received" &&
    summary.balance > 0 &&
    settlement?.status === "AWAITING_CONFIRMATION" &&
    settlement.payeeId === memberId &&
    settlement.payerId !== memberId;

  if (!canPay && !canReceive) {
    return null;
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-theme-text">Settlement</h3>

          <p className="mt-1 text-sm text-theme-text-muted">
            Outstanding balance: {formatTaka(Math.abs(summary.balance))}
          </p>

          <p className="mt-1 text-xs text-theme-text-muted">
            {canPay
              ? "You have an outstanding payment to make."
              : "Your manager has marked the payment as paid. Please confirm receipt."}
          </p>
        </div>

        {canPay && (
          <Button variant="success" onClick={() => setAction("mark-paid")}>
            Pay Now
          </Button>
        )}

        {canReceive && (
          <Button
            variant="success"
            onClick={() => setAction("confirm-received")}
          >
            Confirm Received
          </Button>
        )}
      </div>

      {settlement && (
        <SettlementConfirmationActionModal
          isOpen={Boolean(action)}
          onClose={() => setAction(null)}
          initialAction={action ?? "mark-paid"}
          initialSettlementId={settlement.id}
          onSuccess={() => setAction(null)}
        />
      )}
    </>
  );
};
