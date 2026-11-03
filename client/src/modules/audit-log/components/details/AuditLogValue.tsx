import { Badge } from "@/shared/components/ui/Badge";
import { getPaymentMethodLabel } from "@/shared/constants/paymentMethod";
import { formatDate } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";
import {
  formatStatusLabel,
  getStatusBadgeVariant,
} from "@/shared/utils/status.utils";
import { formatDateTime } from "@/shared/utils/time";

import { getFieldKind } from "../../configs/auditLog.display";
import { REDACTED } from "../../utils/auditLog.redact";

interface Props {
  field: string;
  value: unknown;
}

export const AuditLogValue = ({ field, value }: Props) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-theme-text-muted">—</span>;
  }

  if (value === REDACTED) {
    return <span className="italic text-theme-text-muted">Hidden</span>;
  }

  if (typeof value === "boolean") {
    return <>{value ? "Yes" : "No"}</>;
  }

  if (typeof value === "object") {
    return (
      <code className="break-all font-mono text-xs">
        {JSON.stringify(value)}
      </code>
    );
  }

  const text = String(value);

  switch (getFieldKind(field, value)) {
    case "money":
      return (
        <span className="font-semibold tabular-nums">
          {formatTaka(Number(value))}
        </span>
      );

    case "status":
      return (
        <Badge size="sm" variant={getStatusBadgeVariant(text)}>
          {formatStatusLabel(text)}
        </Badge>
      );

    case "paymentMethod":
      return <>{getPaymentMethodLabel(text)}</>;

    case "dateTime":
      return <>{formatDateTime(text)}</>;

    case "date":
      return <>{formatDate(text)}</>;

    case "id":
      return <span className="tabular-nums">#{text}</span>;

    default:
      return <>{text}</>;
  }
};
