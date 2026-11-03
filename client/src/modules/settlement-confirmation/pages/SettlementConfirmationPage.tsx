import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { formatDateTime } from "@/shared/utils/time";

import { useMySettlementConfirmations } from "../hooks/useMySettlementConfirmations";
import { useSettlementConfirmationHistory } from "../hooks/useSettlementConfirmationHistory";
import { useSubmitSettlementConfirmationAction } from "../hooks/useSubmitSettlementConfirmationAction";
import {
  settlementConfirmationActionSchema,
  type SettlementConfirmationActionFormValues,
} from "../schemas/settlementConfirmation.schema";
import type {
  ISettlementConfirmationRecord,
  SettlementConfirmationAction,
  SettlementConfirmationStatus,
} from "../types/settlementConfirmation.types";

const ACTION_LABELS: Record<string, string> = {
  "mark-paid": "Mark Paid",
  "confirm-received": "Confirm Received",
  reject: "Reject",
  dispute: "Dispute",
};

const ACTION_VARIANTS: Record<string, "soft-success" | "soft-warning" | "soft-error" | "soft-info"> = {
  MARKED_PAID: "soft-warning",
  CONFIRMED_RECEIVED: "soft-success",
  REJECTED: "soft-error",
  DISPUTED: "soft-error",
};

const STATUS_VARIANTS: Record<
  SettlementConfirmationStatus,
  "soft-success" | "soft-warning" | "soft-error" | "soft-info"
> = {
  PENDING: "soft-warning",
  CONFIRMED: "soft-success",
  REJECTED: "soft-error",
  DISPUTED: "soft-error",
};

const getActionLabel = (action: SettlementConfirmationAction) =>
  action.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());

export const SettlementConfirmationPage = () => {
  const { can } = useRBAC();
  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"mark-paid" | "confirm-received" | "reject" | "dispute">("mark-paid");

  const form = useForm<SettlementConfirmationActionFormValues>({
    resolver: zodResolver(settlementConfirmationActionSchema),
    defaultValues: {
      settlementId: "",
      transactionReference: "",
      note: "",
      reason: "",
    },
  });

  const myHistoryQuery = useMySettlementConfirmations({ page: 1, limit: 20, sortOrder: "DESC" });
  const settlementHistoryQuery = useSettlementConfirmationHistory(
    selectedSettlementId ?? undefined,
    { page: 1, limit: 20, sortOrder: "DESC" },
    Boolean(selectedSettlementId),
  );
  const submitMutation = useSubmitSettlementConfirmationAction();

  const pendingAction = useMemo(
    () =>
      actionType === "mark-paid"
        ? "mark-paid"
        : actionType === "confirm-received"
          ? "confirm-received"
          : actionType === "reject"
            ? "reject"
            : "dispute",
    [actionType],
  );

  if (!can("settlement.view")) {
    return null;
  }

  const handleSubmit = (values: SettlementConfirmationActionFormValues) => {
    const settlementId = values.settlementId.trim();
    const normalizedPayload = {
      ...(values.transactionReference?.trim() ? { transactionReference: values.transactionReference.trim() } : {}),
      ...(values.note?.trim() ? { note: values.note.trim() } : {}),
      ...(values.reason?.trim() ? { reason: values.reason.trim() } : {}),
    };

    if (actionType === "reject" || actionType === "dispute") {
      if (!normalizedPayload.reason) {
        form.setError("reason", { type: "required", message: "A reason is required." });
        return;
      }
    }

    submitMutation.mutate(
      {
        settlementId,
        action: actionType,
        payload: normalizedPayload,
      },
      {
        onSuccess: () => {
          setSelectedSettlementId(settlementId);
          form.reset({
            settlementId: "",
            transactionReference: "",
            note: "",
            reason: "",
          });
        },
      },
    );
  };

  const records = myHistoryQuery.data?.data ?? [];
  const historyRecords = settlementHistoryQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">My confirmation history</h2>
              <p className="text-sm text-base-content/60">
                Review the settlement confirmation records you submitted.
              </p>
            </div>
          </div>

          {myHistoryQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md" />
            </div>
          ) : myHistoryQuery.isError ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-error">Failed to load your confirmation history.</p>
              <Button variant="outline" onClick={() => void myHistoryQuery.refetch()}>
                Retry
              </Button>
            </div>
          ) : records.length === 0 ? (
            <div className="py-8 text-center text-base-content/60">
              No confirmation records found yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <th>Settlement</th>
                    <th>Action</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record: ISettlementConfirmationRecord) => (
                    <tr key={record.id}>
                      <td>#{record.settlementId}</td>
                      <td>
                        <Badge variant={ACTION_VARIANTS[record.action] ?? "soft-info"}>
                          {getActionLabel(record.action)}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={STATUS_VARIANTS[record.status] ?? "soft-info"}>
                          {record.status}
                        </Badge>
                      </td>
                      <td>{formatDateTime(record.createdAt)}</td>
                      <td>
                        <Button
                          variant="ghost"
                          onClick={() => setSelectedSettlementId(record.settlementId)}
                        >
                          History
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <h2 className="text-xl font-semibold">Submit action</h2>
          <p className="mb-4 text-sm text-base-content/60">
            Use a valid settlement ID to submit the supported confirmation action.
          </p>

          <div className="mb-4 flex flex-wrap gap-2">
            {(["mark-paid", "confirm-received", "reject", "dispute"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={`btn btn-sm ${actionType === value ? "btn-primary" : "btn-ghost"}`}
                onClick={() => setActionType(value)}
              >
                {ACTION_LABELS[value]}
              </button>
            ))}
          </div>

          <form className="space-y-3" onSubmit={form.handleSubmit(handleSubmit)}>
            <Input
              label="Settlement ID"
              placeholder="Enter settlement ID"
              error={form.formState.errors.settlementId?.message}
              {...form.register("settlementId")}
            />

            {(actionType === "mark-paid" || actionType === "confirm-received") && (
              <Input
                label={actionType === "mark-paid" ? "Transaction reference" : "Note"}
                placeholder={actionType === "mark-paid" ? "Transaction reference" : "Add a note"}
                error={
                  actionType === "mark-paid"
                    ? form.formState.errors.transactionReference?.message
                    : form.formState.errors.note?.message
                }
                {...form.register(
                  actionType === "mark-paid" ? "transactionReference" : "note",
                )}
              />
            )}

            {actionType === "mark-paid" && (
              <Input
                label="Note"
                placeholder="Optional note"
                error={form.formState.errors.note?.message}
                {...form.register("note")}
              />
            )}

            {(actionType === "reject" || actionType === "dispute") && (
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Reason</span>
                </label>
                <textarea
                  className="textarea textarea-bordered min-h-28 w-full"
                  placeholder="Explain the issue"
                  {...form.register("reason")}
                />
                {form.formState.errors.reason && (
                  <span className="mt-1 text-sm text-error">
                    {form.formState.errors.reason.message}
                  </span>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={submitMutation.isPending}
              disabled={submitMutation.isPending}
            >
              {ACTION_LABELS[pendingAction]}
            </Button>
          </form>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Settlement confirmation history</h3>
          {selectedSettlementId && (
            <Button variant="ghost" onClick={() => setSelectedSettlementId(null)}>
              Clear
            </Button>
          )}
        </div>

        {selectedSettlementId ? (
          settlementHistoryQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md" />
            </div>
          ) : settlementHistoryQuery.isError ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-error">Failed to load settlement history.</p>
              <Button variant="outline" onClick={() => void settlementHistoryQuery.refetch()}>
                Retry
              </Button>
            </div>
          ) : historyRecords.length === 0 ? (
            <div className="py-8 text-center text-base-content/60">
              No confirmation history found for settlement #{selectedSettlementId}.
            </div>
          ) : (
            <div className="space-y-3">
              {historyRecords.map((record: ISettlementConfirmationRecord) => (
                <div key={record.id} className="rounded-xl border border-base-300 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{record.user?.name ?? "User"}</p>
                      <p className="text-xs text-base-content/60">{record.user?.email ?? ""}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={ACTION_VARIANTS[record.action] ?? "soft-info"}>
                        {getActionLabel(record.action)}
                      </Badge>
                      <Badge variant={STATUS_VARIANTS[record.status] ?? "soft-info"}>
                        {record.status}
                      </Badge>
                    </div>
                  </div>

                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-base-content/60">Party role</dt>
                      <dd>{record.partyRole}</dd>
                    </div>
                    <div>
                      <dt className="text-base-content/60">Settlement ID</dt>
                      <dd>#{record.settlementId}</dd>
                    </div>
                    <div>
                      <dt className="text-base-content/60">Created</dt>
                      <dd>{formatDateTime(record.createdAt)}</dd>
                    </div>
                  </dl>

                  {record.note && (
                    <div className="mt-3 rounded-lg bg-base-200 p-3 text-sm">
                      {record.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="py-8 text-center text-base-content/60">
            Select a settlement to inspect confirmation history.
          </div>
        )}
      </div>
    </div>
  );
};
