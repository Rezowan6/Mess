import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import type { IMonitoringJob } from "../types/systemMonitoring.types";
import {
  JOB_SOURCE_LABEL,
  JOB_STATUS_BADGE,
} from "./monitoringStatus.config";

export const createJobColumns = (
  onSelect: (job: IMonitoringJob) => void,
): TableColumn<IMonitoringJob>[] => [
  {
    key: "jobId",
    title: "Job",
    sticky: true,
    render: (row) => (
      <button
        type="button"
        onClick={() => onSelect(row)}
        className="min-w-0 text-left transition-opacity hover:opacity-80"
      >
        <p className="truncate font-mono text-xs font-medium text-theme-info">
          {row.jobId}
        </p>
        <p className="truncate text-[11px] text-theme-text-muted">
          {JOB_SOURCE_LABEL[row.source] ?? row.source}
        </p>
      </button>
    ),
  },
  {
    key: "status",
    title: "Status",
    align: "center",
    render: (row) => {
      const config = JOB_STATUS_BADGE[row.status];
      return (
        <div className="flex flex-col items-center gap-1">
          <Badge variant={config.variant} size="sm">
            {config.label}
          </Badge>
          {row.isStuck && (
            <Badge variant="error" size="xs">
              Stuck
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    key: "tenantId",
    title: "Tenant",
    hideOnMobile: true,
    render: (row) => (
      <span className="font-mono text-xs text-theme-text-secondary">
        {row.tenantId ?? "—"}
      </span>
    ),
  },
  {
    key: "attempts",
    title: "Attempts",
    align: "center",
    hideOnMobile: true,
    render: (row) => (
      <span className="tabular-nums text-sm text-theme-text">{row.attempts}</span>
    ),
  },
  {
    key: "startedAt",
    title: "Started",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.startedAt} />,
  },
  {
    key: "leaseExpiresAt",
    title: "Lease",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.leaseExpiresAt} />,
  },
  {
    key: "lastError",
    title: "Last Error",
    wrap: true,
    render: (row) => (
      <span
        title={row.lastError ?? undefined}
        className="block max-w-56 truncate text-xs text-theme-text-muted"
      >
        {row.lastError ?? "—"}
      </span>
    ),
  },
];
