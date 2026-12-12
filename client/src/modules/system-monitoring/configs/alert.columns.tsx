import type { TableColumn } from "@/shared/components/ui/Table";
import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import type { IMonitoringAlert } from "../types/systemMonitoring.types";
import {
  ALERT_STATE_BADGE,
  ALERT_TYPE_LABEL,
} from "./monitoringStatus.config";

export const createAlertColumns = (
  onAcknowledge: (alert: IMonitoringAlert) => void,
  isAcknowledgingId?: string | null,
): TableColumn<IMonitoringAlert>[] => [
  {
    key: "alertType",
    title: "Alert",
    sticky: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-theme-text">
          {ALERT_TYPE_LABEL[row.alertType] ?? row.alertType}
        </p>
        <p
          title={row.message}
          className="mt-0.5 line-clamp-2 text-xs text-theme-text-muted"
        >
          {row.message}
        </p>
      </div>
    ),
  },
  {
    key: "state",
    title: "State",
    align: "center",
    render: (row) => {
      const config = ALERT_STATE_BADGE[row.state];
      return (
        <Badge variant={config.variant} size="sm">
          {config.label}
        </Badge>
      );
    },
  },
  {
    key: "source",
    title: "Source",
    hideOnMobile: true,
    render: (row) => (
      <span className="truncate text-xs text-theme-text-secondary">
        {row.source ?? "—"}
      </span>
    ),
  },
  {
    key: "workerName",
    title: "Worker",
    hideOnMobile: true,
    render: (row) => (
      <span className="truncate text-xs text-theme-text-secondary">
        {row.workerName ?? "—"}
      </span>
    ),
  },
  {
    key: "openedAt",
    title: "Opened",
    align: "center",
    render: (row) => <DateTimeCell date={row.openedAt} />,
  },
  {
    key: "lastSeenAt",
    title: "Last Seen",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.lastSeenAt} />,
  },
  {
    key: "actions",
    title: "",
    align: "right",
    render: (row) => {
      if (row.state !== "open") {
        return null;
      }

      const pending = isAcknowledgingId === row.id;

      return (
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => onAcknowledge(row)}
          className="text-xs"
        >
          {pending ? "…" : "Ack"}
        </Button>
      );
    },
  },
];
