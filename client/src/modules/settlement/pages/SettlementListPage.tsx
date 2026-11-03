import { useMemo, useState } from "react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Modal } from "@/shared/components/ui/Modal";
import { Select } from "@/shared/components/ui/Select";
import { formatCurrency } from "@/shared/utils/currency";
import { formatDateTime } from "@/shared/utils/time";

import { useSettlementSummary } from "../hooks/useSettlementSummary";
import { useSettlements } from "../hooks/useSettlements";
import {
  SETTLEMENT_PAYMENT_METHODS,
  SETTLEMENT_STATUSES,
  type ISettlement,
  type SettlementPaymentMethod,
  type SettlementStatus,
} from "../types/settlement.types";

const statusVariantMap: Record<
  SettlementStatus,
  "success" | "warning" | "error" | "info" | "secondary"
> = {
  PENDING: "warning",
  PAID: "success",
  AWAITING_CONFIRMATION: "secondary",
  COMPLETED: "success",
  CANCELLED: "error",
  DISPUTED: "error",
  EXPIRED: "info",
};

const formatStatusLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export const SettlementListPage = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<SettlementStatus | "ALL">("ALL");
  const [paymentMethod, setPaymentMethod] = useState<
    SettlementPaymentMethod | "ALL"
  >("ALL");
  const [page, setPage] = useState(1);
  const [selectedSettlement, setSelectedSettlement] = useState<ISettlement | null>(
    null,
  );

  const params = useMemo(
    () => ({
      page,
      limit: 10,
      search: search.trim() || undefined,
      status: status === "ALL" ? undefined : status,
      paymentMethod:
        paymentMethod === "ALL" ? undefined : paymentMethod,
      sortBy: "createdAt" as const,
      sortOrder: "DESC" as const,
    }),
    [page, paymentMethod, search, status],
  );

  const { data, isLoading, isError, refetch } = useSettlements(params);
  const summaryQuery = useMemo(
    () => ({
      status: status === "ALL" ? undefined : status,
      paymentMethod:
        paymentMethod === "ALL" ? undefined : paymentMethod,
    }),
    [paymentMethod, status],
  );
  const { data: summaryData } = useSettlementSummary(summaryQuery);

  const settlements = data?.data ?? [];
  const pagination = data?.meta ?? { page: 1, limit: 10, total: 0, totalPages: 1 };
  const summary = summaryData?.data ?? [];

  const handleReset = () => {
    setSearch("");
    setStatus("ALL");
    setPaymentMethod("ALL");
    setPage(1);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="text-error">Failed to load settlements.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Input
          label="Search"
          placeholder="Search by member or payer/payee"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />

        <Select
          label="Status"
          value={status}
          onChange={(event) => {
            setStatus((event.target.value as SettlementStatus | "ALL") ?? "ALL");
            setPage(1);
          }}
          options={[
            { label: "All statuses", value: "ALL" },
            ...SETTLEMENT_STATUSES.map((value) => ({
              label: formatStatusLabel(value),
              value,
            })),
          ]}
        />

        <Select
          label="Payment method"
          value={paymentMethod}
          onChange={(event) => {
            setPaymentMethod(
              (event.target.value as SettlementPaymentMethod | "ALL") ?? "ALL",
            );
            setPage(1);
          }}
          options={[
            { label: "All methods", value: "ALL" },
            ...SETTLEMENT_PAYMENT_METHODS.map((value) => ({
              label: value,
              value,
            })),
          ]}
        />

        <div className="flex items-end">
          <Button variant="outline" onClick={handleReset} className="w-full">
            Reset filters
          </Button>
        </div>
      </div>

      {summary.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => (
            <div
              key={`${item.status}-${item.paymentMethod}`}
              className="rounded-xl border border-base-300 bg-base-100 p-4"
            >
              <p className="text-xs uppercase tracking-wide text-base-content/60">
                {formatStatusLabel(item.status)} · {item.paymentMethod}
              </p>
              <p className="mt-2 text-xl font-semibold">
                {formatCurrency(Number(item.amount || 0), "BDT")}
              </p>
              <p className="text-sm text-base-content/70">{item.count} record(s)</p>
            </div>
          ))}
        </div>
      )}

      {settlements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 py-12 text-center">
          <h3 className="text-lg font-semibold">No settlements found</h3>
          <p className="mt-2 text-sm text-base-content/60">
            Adjust the filters or create a settlement for the active meal session.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-base-300">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>ID</th>
                <th>Member</th>
                <th>Payer → Payee</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {settlements.map((settlement) => (
                <tr key={settlement.id}>
                  <td>#{settlement.id}</td>
                  <td>{settlement.member?.name ?? `Member #${settlement.memberId}`}</td>
                  <td>
                    {settlement.payer?.name ?? `Payer #${settlement.payerId}`} → {" "}
                    {settlement.payee?.name ?? `Payee #${settlement.payeeId}`}
                  </td>
                  <td className="font-medium">
                    {formatCurrency(Number(settlement.amount), settlement.currency)}
                  </td>
                  <td>{settlement.paymentMethod}</td>
                  <td>
                    <Badge variant={statusVariantMap[settlement.status]}>
                      {formatStatusLabel(settlement.status)}
                    </Badge>
                  </td>
                  <td>{formatDateTime(settlement.createdAt)}</td>
                  <td>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedSettlement(settlement)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl border border-base-300 p-3">
        <span className="text-sm text-base-content/70">
          Page {pagination.page} of {pagination.totalPages}
        </span>

        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {selectedSettlement && (
        <Modal
          isOpen={Boolean(selectedSettlement)}
          onClose={() => setSelectedSettlement(null)}
          title={`Settlement #${selectedSettlement.id}`}
          size="lg"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-base-content/60">Amount</p>
              <p className="font-semibold">
                {formatCurrency(
                  Number(selectedSettlement.amount),
                  selectedSettlement.currency,
                )}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Status</p>
              <p className="font-semibold">
                {formatStatusLabel(selectedSettlement.status)}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Member</p>
              <p className="font-semibold">
                {selectedSettlement.member?.name ?? `Member #${selectedSettlement.memberId}`}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Payment method</p>
              <p className="font-semibold">{selectedSettlement.paymentMethod}</p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Payer</p>
              <p className="font-semibold">
                {selectedSettlement.payer?.name ?? `Payer #${selectedSettlement.payerId}`}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Payee</p>
              <p className="font-semibold">
                {selectedSettlement.payee?.name ?? `Payee #${selectedSettlement.payeeId}`}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Created</p>
              <p className="font-semibold">
                {formatDateTime(selectedSettlement.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-sm text-base-content/60">Transaction reference</p>
              <p className="font-semibold">
                {selectedSettlement.transactionReference || "—"}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div>
              <p className="mb-1 text-sm text-base-content/60">Note</p>
              <p className="rounded-lg bg-base-200 p-3 text-sm">
                {selectedSettlement.note || "No note provided."}
              </p>
            </div>

            {selectedSettlement.calculationSnapshot &&
              Object.keys(selectedSettlement.calculationSnapshot).length > 0 && (
                <div>
                  <p className="mb-1 text-sm text-base-content/60">Calculation snapshot</p>
                  <pre className="max-h-64 overflow-auto rounded-lg bg-base-200 p-3 text-xs whitespace-pre-wrap">
                    {JSON.stringify(selectedSettlement.calculationSnapshot, null, 2)}
                  </pre>
                </div>
              )}
          </div>
        </Modal>
      )}
    </div>
  );
};