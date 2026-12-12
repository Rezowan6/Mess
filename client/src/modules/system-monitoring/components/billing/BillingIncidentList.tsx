import { useMemo } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Table, type TableColumn } from "@/shared/components/ui/Table";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import { useBillingIncidents } from "../../hooks/billing/useBillingIncidents";
import type { BillingIncident } from "../../types/billingMonitoring.types";
import { BillingStatusBadge } from "./BillingStatusBadge";

const columns: TableColumn<BillingIncident>[] = [
  {
    key: "alertType",
    title: "Incident",
    sticky: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-theme-text">
          {row.alertType.replaceAll("_", " ")}
        </p>
        <p className="truncate text-[11px] text-theme-text-muted">
          {row.source ?? row.workerName ?? "System"}
        </p>
      </div>
    ),
  },
  {
    key: "state",
    title: "State",
    align: "center",
    render: (row) => (
      <BillingStatusBadge kind="incident-state" value={row.state} />
    ),
  },
  {
    key: "message",
    title: "Message",
    hideOnMobile: true,
    render: (row) => (
      <span className="line-clamp-2 text-xs text-theme-text-secondary">
        {row.message}
      </span>
    ),
  },
  {
    key: "lastSeenAt",
    title: "Last seen",
    align: "center",
    hideOnMobile: true,
    render: (row) => <DateTimeCell date={row.lastSeenAt} />,
  },
];

export const BillingIncidentList = () => {
  const { data, isPending, isError, isFetching, refetch } =
    useBillingIncidents();

  const rows = useMemo(() => data?.data ?? [], [data]);

  if (isPending) {
    return <TableLoadingState rows={6} columns={4} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load billing incidents"
        description="Billing incidents could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-theme-text-muted">
        <span>
          Acknowledge is not resolve — resolved state only appears when the
          server condition clears.
        </span>
        {isFetching ? <span>Refreshing…</span> : null}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No billing incidents"
          description="There are currently no open or acknowledged billing incidents."
        />
      ) : (
        <Table columns={columns} data={rows} />
      )}
    </div>
  );
};
