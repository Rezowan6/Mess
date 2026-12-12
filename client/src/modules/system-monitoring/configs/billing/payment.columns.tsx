import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";
import { formatTaka } from "@/shared/utils/format.utils";

import type { BillingPayment } from "../../types/billingMonitoring.types";
import {
  BILLING_GATEWAY_LABEL,
  resolvePaymentStatusBadge,
} from "./billingStatus.config";

export const createBillingPaymentColumns = (
  onSelect: (payment: BillingPayment) => void,
): TableColumn<BillingPayment>[] => [
  {
    key: "id",
    title: "Payment",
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
      const config = resolvePaymentStatusBadge(row.status);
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
    key: "gateway",
    title: "Gateway",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-sm text-theme-text-secondary">
        {BILLING_GATEWAY_LABEL[row.gateway] ?? row.gateway}
      </span>
    ),
  },
  {
    key: "transactionId",
    title: "Txn / Gateway ID",
    hideOnMobile: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate font-mono text-[11px] text-theme-text-secondary">
          {row.transactionId ?? "—"}
        </p>
        <p className="truncate font-mono text-[10px] text-theme-text-muted">
          {row.gatewayPaymentId ?? "—"}
        </p>
      </div>
    ),
  },
  {
    key: "createdAt",
    title: "Created",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.createdAt} />,
  },
];
