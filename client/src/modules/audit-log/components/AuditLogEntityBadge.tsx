import { Badge } from "@/shared/components/ui/Badge/Badge";

import type { AuditLogEntityType } from "../types/auditLog.types";

const entityLabelMap: Record<AuditLogEntityType, string> = {
  SETTLEMENT: "Settlement",
  PAYMENT_METHOD: "Payment method",
};

export const AuditLogEntityBadge = ({
  entityType,
}: {
  entityType: AuditLogEntityType;
}) => {
  return (
    <Badge size="sm" variant="soft-info">
      {entityLabelMap[entityType] ?? entityType}
    </Badge>
  );
};
