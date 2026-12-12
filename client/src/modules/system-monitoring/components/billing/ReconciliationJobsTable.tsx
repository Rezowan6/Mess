import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Button } from "@/shared/components/ui/Button";
import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Select } from "@/shared/components/ui/Select";
import { Table } from "@/shared/components/ui/Table";

import { createReconciliationJobColumns } from "../../configs/billing/reconciliationJob.columns";
import { useBillingReconciliationJobs } from "../../hooks/billing/useBillingReconciliationJobs";
import type {
  BillingListParams,
  BillingReconciliationJob,
} from "../../types/billingMonitoring.types";
import { ReconciliationJobDetailsPanel } from "./ReconciliationJobDetailsPanel";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const ReconciliationJobsTable = () => {
  const [filters, setFilters] = useState<BillingListParams>({
    page: 1,
    limit: 20,
  });
  const [tenantSearch, setTenantSearch] = useState("");
  const [selected, setSelected] = useState<BillingReconciliationJob | null>(
    null,
  );

  const queryParams = useMemo(
    () => ({
      ...filters,
      tenantId: tenantSearch.trim() || undefined,
    }),
    [filters, tenantSearch],
  );

  const { data, isPending, isError, isFetching, refetch } =
    useBillingReconciliationJobs(queryParams);

  const rows = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const page = filters.page ?? 1;

  const columns = useMemo(
    () => createReconciliationJobColumns((job) => setSelected(job)),
    [],
  );

  if (isPending) {
    return <TableLoadingState rows={8} columns={6} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load reconciliation jobs"
        description="Billing reconciliation jobs could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <SearchInput
            value={tenantSearch}
            onChange={(value) => {
              setTenantSearch(value);
              setFilters((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Tenant ID…"
            debounce
          />
          <Select
            value={filters.status ?? ""}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                status: e.target.value || undefined,
                page: 1,
              }))
            }
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="flex items-center gap-2">
          {isFetching ? (
            <span className="text-xs text-theme-text-muted">Refreshing…</span>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFilters({ page: 1, limit: 20 });
              setTenantSearch("");
            }}
          >
            Reset
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No reconciliation jobs"
          description="No billing reconciliation jobs match the current filters."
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

      <ReconciliationJobDetailsPanel
        jobId={selected?.id}
        status={selected?.status}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
