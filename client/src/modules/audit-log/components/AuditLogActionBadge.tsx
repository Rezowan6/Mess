import { Badge } from "@/shared/components/ui/Badge/Badge";

import type { AuditLogAction } from "../types/auditLog.types";

const actionLabelMap: Record<AuditLogAction, string> = {
  SETTLEMENT_CREATED: "Settlement created",
  SETTLEMENT_PAID: "Marked paid",
  SETTLEMENT_CONFIRMED: "Confirmed receipt",
  SETTLEMENT_CANCELLED: "Cancelled",
  SETTLEMENT_DISPUTED: "Disputed",
  SETTLEMENT_UPDATED: "Updated",
  SETTLEMENT_DISPUTE_RESOLVED: "Dispute resolved",
  SETTLEMENT_DISPUTE_ESCALATED: "Dispute escalated",
  PAYMENT_METHOD_CREATED: "Payment method created",
  PAYMENT_METHOD_UPDATED: "Payment method updated",
  PAYMENT_METHOD_DELETED: "Payment method deleted",
};

const variantMap: Record<
  AuditLogAction,
  "soft-success" | "soft-error" | "soft-warning" | "soft-info"
> = {
  SETTLEMENT_CREATED: "soft-success",
  SETTLEMENT_PAID: "soft-info",
  SETTLEMENT_CONFIRMED: "soft-success",
  SETTLEMENT_CANCELLED: "soft-warning",
  SETTLEMENT_DISPUTED: "soft-error",
  SETTLEMENT_UPDATED: "soft-info",
  SETTLEMENT_DISPUTE_RESOLVED: "soft-success",
  SETTLEMENT_DISPUTE_ESCALATED: "soft-warning",
  PAYMENT_METHOD_CREATED: "soft-success",
  PAYMENT_METHOD_UPDATED: "soft-info",
  PAYMENT_METHOD_DELETED: "soft-error",
};

export const AuditLogActionBadge = ({ action }: { action: AuditLogAction }) => {
  const label = actionLabelMap[action] ?? action;

  return (
    <Badge size="sm" variant={variantMap[action] ?? "soft-info"}>
      {label}
    </Badge>
  );
};
