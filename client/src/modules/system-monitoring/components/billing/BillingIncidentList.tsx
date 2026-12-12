import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Pagination } from "@/shared/components/ui/Pagination";
import { Table, type TableColumn } from "@/shared/components/ui/Table";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import { useBillingIncidents } from "../../hooks/billing/useBillingIncidents";
import type {
  BillingIncident,
  BillingListParams,
} from "../../types/billingMonitoring.types";
import { BillingStatusBadge } from "./BillingStatusBadge";

const columns: TableColumn<BillingIncident>[] = [
  {
    key: "type",
    title: "Incident",
    sticky: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-theme-text">
          {row.type.replaceAll("_", " ")}
        </p>
        <p className="truncate text-[11px] text-theme-text-muted">
          {row.tenantName || row.tenantId}
        </p>
      </div>
    ),
  },
  {
    key: "severity",
    title: "Severity",
    align: "center",
    render: (row) => (
      <BillingStatusBadge kind="incident-severity" value={row.severity} />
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
    key: "relatedEntityId",
    title: "Entity",
    hideOnMobile: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="text-[11px] text-theme-text-muted">
          {row.relatedEntityType}
        </p>
        <p className="truncate font-mono text-xs text-theme-text-secondary">
          {row.relatedEntityId}
        </p>
      </div>
    ),
  },
  {
    key: "safeMessage",
    title: "Message",
    hideOnMobile: true,
    render: (row) => (
      <span className="line-clamp-2 text-xs text-theme-text-secondary">
        {row.safeMessage}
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
  const [filters, setFilters] = useState<BillingListParams>({
    page: 1,
    limit: 20,
  });

  const { data, isPending, isError, isFetching, refetch } =
    useBillingIncidents(filters);

  const rows = useMemo(() => data?.data ?? [], [data]);
  const totalPages = data?.meta?.totalPages ?? 1;
  const page = filters.page ?? 1;

  if (isPending) {
    return <TableLoadingState rows={6} columns={5} />;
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

      {totalPages > 1 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={(next) => setFilters((prev) => ({ ...prev, page: next }))}
        />
      ) : null}
    </div>
  );
};
