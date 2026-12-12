import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import type { BillingReconciliationJob } from "../../types/billingMonitoring.types";
import { resolveJobStatusBadge } from "./billingStatus.config";

export const createReconciliationJobColumns = (
  onSelect: (job: BillingReconciliationJob) => void,
): TableColumn<BillingReconciliationJob>[] => [
  {
    key: "id",
    title: "Job",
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
          {row.operationType}
        </p>
      </button>
    ),
  },
  {
    key: "status",
    title: "Status",
    align: "center",
    render: (row) => {
      const config = resolveJobStatusBadge(row.status);
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "tenantId",
    title: "Tenant / Ref",
    hideOnMobile: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate font-mono text-[11px] text-theme-text-secondary">
          {row.tenantId}
        </p>
        <p className="truncate font-mono text-[10px] text-theme-text-muted">
          {row.referenceId}
        </p>
      </div>
    ),
  },
  {
    key: "attempts",
    title: "Attempts",
    align: "center",
    hideOnMobile: true,
    render: (row) => (
      <span className="tabular-nums text-sm text-theme-text">
        {row.attempts}/{row.maxAttempts}
      </span>
    ),
  },
  {
    key: "requestedBy",
    title: "Requested by",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-xs text-theme-text-secondary">{row.requestedBy}</span>
    ),
  },
  {
    key: "nextRetryAt",
    title: "Next retry",
    align: "center",
    hideOnMobile: true,
    render: (row) =>
      row.nextRetryAt ? (
        <DateTimeCell date={row.nextRetryAt} />
      ) : (
        <span className="text-theme-text-muted">—</span>
      ),
  },
];
