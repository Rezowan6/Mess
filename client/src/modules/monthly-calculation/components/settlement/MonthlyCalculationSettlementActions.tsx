import { Button } from "@/shared/components/ui/Button";

import type { IMonthlyCalculationMember } from "../../types/monthlyCalculation.types";
import { SettlementStatusBadge } from "./SettlementStatusBadge";

interface Props {
  member: IMonthlyCalculationMember;
  currentUserId?: number;
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
}

export const MonthlyCalculationSettlementActions = ({
  member,
  currentUserId,
  onPay,
  onConfirmReceived,
}: Props) => {
  const settlementStatus = member.settlementStatus;
  const hasSettlement = member.settlementId !== null;

  const canPay =
    Boolean(onPay) && member.status === "Received" && !hasSettlement;

  const canConfirmReceived =
    Boolean(onConfirmReceived) &&
    member.status === "Payable" &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    currentUserId !== undefined &&
    Number(member.payerId) === Number(member.userId) &&
    Number(member.payeeId) === Number(currentUserId);

  const managerPaymentPending =
    member.status === "Received" &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    currentUserId !== undefined &&
    Number(member.payerId) === Number(currentUserId) &&
    Number(member.payeeId) === Number(member.userId);

  if (settlementStatus === "COMPLETED") {
    return <SettlementStatusBadge status="COMPLETED" />;
  }

  if (managerPaymentPending) {
    return <SettlementStatusBadge status="AWAITING_CONFIRMATION" />;
  }

  if (!canPay && !canConfirmReceived) {
    return <span className=" text-theme-text-muted">—</span>;
  }

  return (
    <div className="flex items-center justify-center gap-1">
      {canPay && (
        <Button
          type="button"
          variant="pay"
          aria-label={`Pay ${member.name}`}
          onClick={() => onPay?.(member)}
        >
          Pay
        </Button>
      )}

      {canConfirmReceived && (
        <Button
          type="button"
          variant="premium"
          aria-label={`Confirm payment received from ${member.name}`}
          onClick={() => onConfirmReceived?.(member)}
        >
          Received
        </Button>
      )}
    </div>
  );
};
