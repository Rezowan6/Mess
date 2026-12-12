import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Button } from "@/shared/components/ui/Button";
import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Select } from "@/shared/components/ui/Select";
import { Table } from "@/shared/components/ui/Table";

import { createBillingSubscriptionColumns } from "../../configs/billing/subscription.columns";
import { useBillingSubscriptions } from "../../hooks/billing/useBillingSubscriptions";
import type {
  BillingListParams,
  BillingSubscription,
} from "../../types/billingMonitoring.types";
import { SubscriptionDiagnosticsPanel } from "./SubscriptionDiagnosticsPanel";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "FREE", label: "Free" },
];

export const SubscriptionOperationsTable = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "";
  const initialNeedsAttention =
    searchParams.get("needsAttention") === "true" ? true : undefined;

  const [filters, setFilters] = useState<BillingListParams>({
    page: 1,
    limit: 20,
    status: initialStatus || undefined,
    needsAttention: initialNeedsAttention,
  });
  const [tenantSearch, setTenantSearch] = useState("");
  const [selected, setSelected] = useState<BillingSubscription | null>(null);

  const queryParams = useMemo(
    () => ({
      ...filters,
      tenantId: tenantSearch.trim() || undefined,
    }),
    [filters, tenantSearch],
  );

  const { data, isPending, isError, isFetching, refetch } =
    useBillingSubscriptions(queryParams);

  const rows = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const page = filters.page ?? 1;

  const columns = useMemo(
    () =>
      createBillingSubscriptionColumns((subscription) =>
        setSelected(subscription),
      ),
    [],
  );

  if (isPending) {
    return <TableLoadingState rows={8} columns={6} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load subscriptions"
        description="Billing subscription operations could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SearchInput
            value={tenantSearch}
            onChange={(value) => {
              setTenantSearch(value);
              setFilters((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Tenant ID or name…"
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
          <label className="flex items-center gap-2 text-sm text-theme-text-secondary">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={Boolean(filters.needsAttention)}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  needsAttention: e.target.checked ? true : undefined,
                  page: 1,
                }))
              }
            />
            Needs attention
          </label>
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
          title="No subscriptions found"
          description="Try adjusting filters or search for a different tenant."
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

      <SubscriptionDiagnosticsPanel
        subscriptionId={selected?.id}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
