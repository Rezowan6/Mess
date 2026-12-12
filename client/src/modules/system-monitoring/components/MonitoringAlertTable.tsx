import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Select } from "@/shared/components/ui/Select";
import { Table } from "@/shared/components/ui/Table";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";
import { Badge } from "@/shared/components/ui/Badge";
import { formatDateTime } from "@/shared/utils/time";
import { neuCardClass } from "@/shared/components/ui/SummaryStat";
import { cn } from "@/shared/utils/cn";

import { createAlertColumns } from "../configs/alert.columns";
import {
  ALERT_STATE_BADGE,
  ALERT_TYPE_LABEL,
  ALERT_TYPE_TIMELINE_TONE,
} from "../configs/monitoringStatus.config";
import { useAcknowledgeMonitoringAlert } from "../hooks/useAcknowledgeMonitoringAlert";
import { useMonitoringAlerts } from "../hooks/useMonitoringAlerts";
import type {
  IMonitoringAlert,
  IMonitoringAlertListParams,
  MonitoringAlertState,
} from "../types/systemMonitoring.types";
import { MONITORING_ALERT_STATES } from "../types/systemMonitoring.types";

const stateOptions = [
  { value: "", label: "All states" },
  ...MONITORING_ALERT_STATES.map((state) => ({
    value: state,
    label: state.charAt(0).toUpperCase() + state.slice(1),
  })),
];

export const MonitoringAlertTable = () => {
  const [filters, setFilters] = useState<IMonitoringAlertListParams>({});
  const { data, isPending, isError, isFetching, refetch } =
    useMonitoringAlerts(filters);
  const acknowledge = useAcknowledgeMonitoringAlert();

  const alerts = data?.data ?? [];
  const openCount = alerts.filter((a) => a.state === "open").length;

  const columns = useMemo(
    () =>
      createAlertColumns(
        (alert) => {
          if (alert.state !== "open") return;
          acknowledge.mutate(alert.id);
        },
        acknowledge.isPending ? acknowledge.variables ?? null : null,
      ),
    [acknowledge],
  );

  if (isPending) {
    return <TableLoadingState rows={6} columns={5} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load alerts"
        description="Monitoring alerts could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <Select
            label="State"
            options={stateOptions}
            value={filters.state ?? ""}
            onChange={(event) =>
              setFilters({
                state: (event.target.value || undefined) as
                  | MonitoringAlertState
                  | undefined,
              })
            }
          />
        </div>
        <p className="text-xs text-theme-text-muted">
          {openCount} open · {alerts.length} shown
          {isFetching ? " · Refreshing…" : ""}
        </p>
      </div>

      {alerts.length === 0 ? (
        <EmptyState
          title="No alerts"
          description="No monitoring alerts match the current filter."
        />
      ) : (
        <>
          <Table
            columns={columns}
            data={alerts}
            rowKey="id"
            updating={isFetching}
            error={isError}
            refetch={() => void refetch()}
            message={{
              empty: {
                title: "No alerts",
                description: "No alerts to display.",
              },
              error: {
                title: "Failed to refresh alerts",
                description: "Showing the last successful snapshot if available.",
              },
            }}
          />

          <div className={cn(neuCardClass, "p-4")}>
            <h3 className="mb-3 text-sm font-semibold text-theme-text">
              Recent activity
            </h3>
            <AlertTimeline alerts={alerts.slice(0, 10)} />
          </div>
        </>
      )}
    </div>
  );
};

const AlertTimeline = ({ alerts }: { alerts: IMonitoringAlert[] }) => {
  if (alerts.length === 0) return null;

  return (
    <Timeline>
      {alerts.map((alert) => {
        const state = ALERT_STATE_BADGE[alert.state];
        const tone = ALERT_TYPE_TIMELINE_TONE[alert.alertType] ?? "muted";

        return (
          <TimelineItem key={alert.id} tone={tone}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-theme-text">
                    {ALERT_TYPE_LABEL[alert.alertType] ?? alert.alertType}
                  </span>
                  <Badge variant={state.variant} size="xs">
                    {state.label}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-theme-text-muted">
                  {alert.message}
                </p>
              </div>
              <span className="text-[11px] text-theme-text-muted">
                {formatDateTime(alert.openedAt)}
              </span>
            </div>
          </TimelineItem>
        );
      })}
    </Timeline>
  );
};
