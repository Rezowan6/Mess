import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";
import { StatusIndicator } from "@/shared/components/ui/StatusIndicator";

import type { IMonitoringWorker } from "../types/systemMonitoring.types";
import {
  LAST_RUN_STATUS_BADGE,
  WORKER_PRESENCE_BADGE,
  WORKER_PRESENCE_INDICATOR,
  WORKER_STATUS_BADGE,
} from "./monitoringStatus.config";

export const workerColumns: TableColumn<IMonitoringWorker>[] = [
  {
    key: "workerName",
    title: "Worker",
    sticky: true,
    render: (row) => {
      const presence = WORKER_PRESENCE_INDICATOR[row.presence];

      return (
        <div className="flex items-center gap-2">
          <StatusIndicator
            active={presence.active}
            activeClassName={presence.activeClassName}
            inactiveClassName={presence.inactiveClassName}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-theme-text">
              {row.workerName}
            </p>
            <p className="truncate font-mono text-[11px] text-theme-text-muted">
              {row.instanceId}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    key: "workerType",
    title: "Type",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-sm capitalize text-theme-text-secondary">
        {row.workerType}
      </span>
    ),
  },
  {
    key: "processRole",
    title: "Role",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-sm capitalize text-theme-text-secondary">
        {row.processRole}
      </span>
    ),
  },
  {
    key: "presence",
    title: "Presence",
    align: "center",
    render: (row) => {
      const config = WORKER_PRESENCE_BADGE[row.presence];
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "status",
    title: "Status",
    align: "center",
    hideOnMobile: true,
    render: (row) => {
      const config = WORKER_STATUS_BADGE[row.status];
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "lastHeartbeatAt",
    title: "Last Heartbeat",
    align: "center",
    render: (row) => <DateTimeCell date={row.lastHeartbeatAt} />,
  },
  {
    key: "lastRunStatus",
    title: "Last Run",
    align: "center",
    hideOnMobile: true,
    render: (row) => {
      if (!row.lastRunStatus) {
        return <span className="text-xs text-theme-text-muted">—</span>;
      }

      const config = LAST_RUN_STATUS_BADGE[row.lastRunStatus];
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "lastError",
    title: "Last Error",
    wrap: true,
    hideOnMobile: true,
    render: (row) => (
      <span
        title={row.lastError ?? undefined}
        className="block max-w-48 truncate text-xs text-theme-text-muted"
      >
        {row.lastError ?? "—"}
      </span>
    ),
  },
];
