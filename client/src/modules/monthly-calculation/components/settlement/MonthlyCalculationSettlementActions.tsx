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
  const hasSettlement = Boolean(member.settlementId);

  const normalizedRole = String(currentUserRole ?? "")
    .trim()
    .toUpperCase();

  const isManager = normalizedRole === "MANAGER";

  const isCurrentUser = Number(member.userId) === Number(currentUserId);

  const isCurrentUserPayer =
    currentUserId !== undefined &&
    Number(member.payerId) === Number(currentUserId);

  const isCurrentUserPayee =
    currentUserId !== undefined &&
    Number(member.payeeId) === Number(currentUserId);

  /*
   * Manager pays a member whose balance is Received.
   *
   * Manager's own Payable balance is intentionally excluded here.
   * That payment is made from My Profile and requires Admin approval.
   */
  const canPay =
    Boolean(onPay) &&
    member.status === "Received" &&
    !isCurrentUser &&
    !hasSettlement;

  /*
   * Member/manager receives money from the payer.
   * Existing confirmation flow remains unchanged.
   */
  const canConfirmReceived =
    Boolean(onConfirmReceived) &&
    member.status === "Payable" &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    Number(member.payerId) === Number(member.userId) &&
    isCurrentUserPayee;

  /*
   * Show Pending after the current manager has submitted a payment.
   *
   * This preserves the existing Manager → Member flow.
   * It also prevents the Pay button from appearing again while pending.
   */
  const managerPaymentPending =
    isManager &&
    hasSettlement &&
    settlementStatus === "AWAITING_CONFIRMATION" &&
    isCurrentUserPayer;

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
