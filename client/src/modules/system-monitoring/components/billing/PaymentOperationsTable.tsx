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

import { createBillingPaymentColumns } from "../../configs/billing/payment.columns";
import { useBillingPayments } from "../../hooks/billing/useBillingPayments";
import type {
  BillingListParams,
  BillingPayment,
} from "../../types/billingMonitoring.types";
import { PaymentDetailsPanel } from "./PaymentDetailsPanel";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SUCCESS", label: "Success" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const GATEWAY_OPTIONS = [
  { value: "", label: "All gateways" },
  { value: "BKASH", label: "bKash" },
  { value: "NAGAD", label: "Nagad" },
  { value: "ROCKET", label: "Rocket" },
  { value: "STRIPE", label: "Stripe" },
];

export const PaymentOperationsTable = () => {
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
  const [selected, setSelected] = useState<BillingPayment | null>(null);

  const queryParams = useMemo(
    () => ({
      ...filters,
      tenantId: tenantSearch.trim() || undefined,
    }),
    [filters, tenantSearch],
  );

  const { data, isPending, isError, isFetching, refetch } =
    useBillingPayments(queryParams);

  const payments = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const page = filters.page ?? 1;

  const columns = useMemo(
    () => createBillingPaymentColumns((payment) => setSelected(payment)),
    [],
  );

  const handleReset = () => {
    setFilters({ page: 1, limit: 20 });
    setTenantSearch("");
  };

  if (isPending) {
    return <TableLoadingState rows={8} columns={6} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load payments"
        description="Billing payment operations could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <Select
            value={filters.gateway ?? ""}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                gateway: e.target.value || undefined,
                page: 1,
              }))
            }
            options={GATEWAY_OPTIONS}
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
          <Button type="button" variant="ghost" onClick={handleReset}>
            Reset
          </Button>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          title="No payments found"
          description="Try adjusting filters or search for a different tenant."
        />
      ) : (
        <Table columns={columns} data={payments} />
      )}

      {totalPages > 1 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={(next) => setFilters((prev) => ({ ...prev, page: next }))}
        />
      ) : null}

      <PaymentDetailsPanel
        paymentId={selected?.id}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
