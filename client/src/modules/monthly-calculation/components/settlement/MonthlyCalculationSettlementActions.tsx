import { CheckCircle2, Clock } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import type { IMonthlyCalculationMember } from "../../types/monthlyCalculation.types";

interface Props {
  member: IMonthlyCalculationMember;
  currentUserId?: number;
  currentUserRole?: string;
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
}

const SettlementStatusBadge = ({
  status,
}: {
  status: "AWAITING_CONFIRMATION" | "COMPLETED";
}) => {
  if (status === "AWAITING_CONFIRMATION") {
    return (
      <Badge size="sm" variant="soft-warning" leftIcon={<Clock size={13} />}>
        Pending
      </Badge>
    );
  }

  return (
    <Badge
      size="sm"
      variant="soft-success"
      leftIcon={<CheckCircle2 size={13} />}
    >
      Completed
    </Badge>
  );
};

export const MonthlyCalculationSettlementActions = ({
  member,
  currentUserId,
  currentUserRole,
  onPay,
  onConfirmReceived,
}: Props) => {
  const settlementStatus = member.settlementStatus;
  const hasSettlement = member.settlementId !== null;

  const canPay =
    Boolean(onPay) &&
    ((member.status === "Received" &&
      Number(member.userId) !== Number(currentUserId)) ||
      (member.status === "Payable" &&
        currentUserRole === "manager" &&
        Number(member.userId) === Number(currentUserId))) &&
    !hasSettlement;

  const canConfirmReceived =
    Boolean(onConfirmReceived) &&
    member.status === "Payable" &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    currentUserId !== undefined &&
    Number(member.payerId) === Number(member.userId) &&
    Number(member.payeeId) === Number(currentUserId);

  const managerPaymentPending =
    (member.status === "Received" || member.status === "Payable") &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    currentUserId !== undefined &&
    Number(member.payerId) === Number(currentUserId) &&
    (Number(member.payeeId) === Number(member.userId) ||
      (currentUserRole === "manager" &&
        Number(member.userId) === Number(currentUserId)));

  if (settlementStatus === "COMPLETED") {
    return <SettlementStatusBadge status="COMPLETED" />;
  }

  if (managerPaymentPending) {
    return <SettlementStatusBadge status="AWAITING_CONFIRMATION" />;
  }

  if (!canPay && !canConfirmReceived) {
    return <span className="text-theme-text-muted">—</span>;
  }

  return (
    <div className="flex items-center gap-1">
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
