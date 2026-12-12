import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Server,
  XCircle,
} from "lucide-react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Badge } from "@/shared/components/ui/Badge";
import { SummaryStat, neuCardClass } from "@/shared/components/ui/SummaryStat";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";
import { ROUTES } from "@/shared/constants/routes";
import { formatDateTime } from "@/shared/utils/time";
import { cn } from "@/shared/utils/cn";

import {
  ALERT_STATE_BADGE,
  ALERT_TYPE_LABEL,
  ALERT_TYPE_TIMELINE_TONE,
  JOB_SOURCE_LABEL,
  WORKER_COUNT_TONE,
} from "../configs/monitoringStatus.config";
import { useMonitoringOverview } from "../hooks/useMonitoringOverview";
import type { IMonitoringJobSourceSummary } from "../types/systemMonitoring.types";

const aggregateJobCounts = (sources: IMonitoringJobSourceSummary[]) => {
  return sources.reduce(
    (acc, source) => {
      acc.pending += source.pending;
      acc.processing += source.processing;
      acc.failed += source.failed;
      acc.expiredLease += source.expiredLease;
      return acc;
    },
    { pending: 0, processing: 0, failed: 0, expiredLease: 0 },
  );
};

export const MonitoringOverviewCards = () => {
  const { data, isPending, isError, isFetching, refetch, dataUpdatedAt } =
    useMonitoringOverview();

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-theme-sm" />
          ))}
        </div>
        <Skeleton className="h-40 rounded-theme-sm" />
        <Skeleton className="h-48 rounded-theme-sm" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <ErrorState
        title="Failed to load monitoring overview"
        description="System monitoring data could not be loaded. Check connectivity and try again."
        onRetry={() => void refetch()}
      />
    );
  }

  const overview = data.data;
  const jobTotals = aggregateJobCounts(overview.sources ?? []);
  const openAlerts = (overview.alerts ?? []).filter(
    (alert) => alert.state === "open",
  );
  const recentAlerts = (overview.alerts ?? []).slice(0, 8);
  const updatedLabel = dataUpdatedAt
    ? formatDateTime(new Date(dataUpdatedAt).toISOString())
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-theme-text-muted">
        <span>
          {isFetching ? "Refreshing…" : "Live snapshot"}
          {updatedLabel ? ` · Updated ${updatedLabel}` : null}
        </span>
        <div className="flex flex-wrap gap-2">
          <Link
            to={ROUTES.SYSTEM_MONITORING_WORKERS}
            className="text-theme-info hover:underline"
          >
            Workers
          </Link>
          <span aria-hidden>·</span>
          <Link
            to={ROUTES.SYSTEM_MONITORING_JOBS}
            className="text-theme-info hover:underline"
          >
            Jobs
          </Link>
          <span aria-hidden>·</span>
          <Link
            to={ROUTES.SYSTEM_MONITORING_ALERTS}
            className="text-theme-info hover:underline"
          >
            Alerts
          </Link>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-theme-text">Workers</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryStat
            label="Total"
            amount={overview.workers.total}
            prefix=""
            decimals={0}
            tone={WORKER_COUNT_TONE.total}
            layout="stacked"
          />
          <SummaryStat
            label="Online"
            amount={overview.workers.online}
            prefix=""
            decimals={0}
            tone={WORKER_COUNT_TONE.online}
            layout="stacked"
          />
          <SummaryStat
            label="Stale"
            amount={overview.workers.stale}
            prefix=""
            decimals={0}
            tone={WORKER_COUNT_TONE.stale}
            layout="stacked"
          />
          <SummaryStat
            label="Offline"
            amount={overview.workers.offline}
            prefix=""
            decimals={0}
            tone={WORKER_COUNT_TONE.offline}
            layout="stacked"
          />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-theme-text">Jobs</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryStat
            label="Pending"
            amount={jobTotals.pending}
            prefix=""
            decimals={0}
            tone="info"
            layout="stacked"
          />
          <SummaryStat
            label="Processing"
            amount={jobTotals.processing}
            prefix=""
            decimals={0}
            tone="accent"
            layout="stacked"
          />
          <SummaryStat
            label="Failed"
            amount={jobTotals.failed}
            prefix=""
            decimals={0}
            tone="error"
            layout="stacked"
          />
          <SummaryStat
            label="Expired lease"
            amount={jobTotals.expiredLease}
            prefix=""
            decimals={0}
            tone="warning"
            layout="stacked"
          />
        </div>
      </section>

      <section className={cn(neuCardClass, "space-y-3 p-4")}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-theme-text">
              Job sources
            </h2>
            <p className="text-xs text-theme-text-muted">
              Pending / processing / failed / expired lease per pipeline
            </p>
          </div>
          <Server className="size-4 text-theme-text-muted" aria-hidden />
        </div>

        {(overview.sources?.length ?? 0) === 0 ? (
          <EmptyState
            title="No job sources"
            description="No background job source summary is available yet."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {overview.sources.map((source) => (
              <div
                key={source.source}
                className="rounded-theme-sm border border-theme-border-subtle bg-theme-surface/40 p-3"
              >
                <p className="text-sm font-medium text-theme-text">
                  {JOB_SOURCE_LABEL[source.source] ?? source.source}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="soft-info" size="xs">
                    P {source.pending}
                  </Badge>
                  <Badge variant="soft-secondary" size="xs">
                    R {source.processing}
                  </Badge>
                  <Badge variant="soft-error" size="xs">
                    F {source.failed}
                  </Badge>
                  <Badge variant="soft-warning" size="xs">
                    L {source.expiredLease}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={cn(neuCardClass, "space-y-3 p-4")}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-theme-text">
              Open alerts
            </h2>
            <p className="text-xs text-theme-text-muted">
              {openAlerts.length} open · showing latest from overview payload
            </p>
          </div>
          <div className="flex items-center gap-2 text-theme-text-muted">
            <AlertTriangle className="size-4" aria-hidden />
            <Activity className="size-4" aria-hidden />
          </div>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="flex items-center gap-2 py-6 text-sm text-theme-text-muted">
            <CheckCircle2 className="size-4 text-theme-success" aria-hidden />
            No recent alerts in the overview snapshot.
          </div>
        ) : (
          <Timeline>
            {recentAlerts.map((alert) => {
              const state = ALERT_STATE_BADGE[alert.state];
              const tone = ALERT_TYPE_TIMELINE_TONE[alert.alertType] ?? "muted";

              return (
                <TimelineItem key={alert.id} tone={tone}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-theme-text">
                          {ALERT_TYPE_LABEL[alert.alertType] ?? alert.alertType}
                        </p>
                        <Badge variant={state.variant} size="xs">
                          {state.label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-theme-text-muted">
                        {alert.message}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-theme-text-muted">
                        {alert.workerName ? (
                          <span>Worker: {alert.workerName}</span>
                        ) : null}
                        {alert.source ? <span>Source: {alert.source}</span> : null}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-theme-text-muted">
                      <Clock3 className="size-3" aria-hidden />
                      {formatDateTime(alert.openedAt)}
                    </span>
                  </div>
                </TimelineItem>
              );
            })}
          </Timeline>
        )}

        {openAlerts.length > 0 && (
          <div className="flex items-center gap-2 pt-1 text-xs text-theme-danger">
            <XCircle className="size-3.5 shrink-0" aria-hidden />
            <span>
              {openAlerts.length} open alert
              {openAlerts.length === 1 ? "" : "s"} require attention.
            </span>
            <Link
              to={ROUTES.SYSTEM_MONITORING_ALERTS}
              className="font-medium text-theme-info hover:underline"
            >
              View all
            </Link>
          </div>
        )}
      </section>
    </div>
  );
};
