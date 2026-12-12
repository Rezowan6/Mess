import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";
import { formatTaka } from "@/shared/utils/format.utils";

import type { BillingSubscription } from "../../types/billingMonitoring.types";
import {
  BILLING_CHANGE_TYPE_LABEL,
  resolvePaymentStatusBadge,
  resolveSubscriptionStatusBadge,
} from "./billingStatus.config";

export const createBillingSubscriptionColumns = (
  onSelect: (subscription: BillingSubscription) => void,
): TableColumn<BillingSubscription>[] => [
  {
    key: "id",
    title: "Subscription",
    sticky: true,
    render: (row) => (
      <button
        type="button"
        onClick={() => onSelect(row)}
        className="min-w-0 text-left transition-opacity hover:opacity-80"
      >
        <p className="truncate font-mono text-xs font-medium text-theme-info">
          {row.id}
        </p>
        <p className="truncate text-[11px] text-theme-text-muted">
          {row.tenantName || row.tenantId}
        </p>
      </button>
    ),
  },
  {
    key: "status",
    title: "Status",
    align: "center",
    render: (row) => {
      const config = resolveSubscriptionStatusBadge(row.status);
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "needsAttention",
    title: "Attention",
    align: "center",
    render: (row) =>
      row.needsAttention ? (
        <Badge variant="error" size="xs">
          Attention
        </Badge>
      ) : (
        <span className="text-theme-text-muted">—</span>
      ),
  },
  {
    key: "planName",
    title: "Plan",
    hideOnMobile: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate text-sm text-theme-text">{row.planName}</p>
        <p className="text-[11px] text-theme-text-muted">
          {BILLING_CHANGE_TYPE_LABEL[row.changeType] ?? row.changeType}
        </p>
      </div>
    ),
  },
  {
    key: "amount",
    title: "Amount",
    align: "right",
    render: (row) => (
      <span className="tabular-nums text-sm font-medium text-theme-text">
        {formatTaka(row.amount)}
      </span>
    ),
  },
  {
    key: "linkedPaymentStatus",
    title: "Payment",
    align: "center",
    hideOnMobile: true,
    render: (row) => {
      if (!row.linkedPaymentStatus) {
        return <span className="text-theme-text-muted">—</span>;
      }
      const config = resolvePaymentStatusBadge(row.linkedPaymentStatus);
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "endDate",
    title: "Ends",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.endDate} />,
  },
];
