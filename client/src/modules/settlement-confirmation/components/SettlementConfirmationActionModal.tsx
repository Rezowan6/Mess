import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { Textarea } from "@/shared/components/ui/Textarea";
import { FormInput } from "@/shared/forms/FormInput";
import { cn } from "@/shared/utils/cn";
import { useMySettlements } from "@/modules/settlement/hooks/useMySettlements";
import {
  type SettlementAction,
} from "@/shared/constants/settlement.constants";

import {
  SETTLEMENT_CONFIRMATION_ACTION_LABELS,
} from "../configs/settlementConfirmation.config";
import { useSubmitSettlementConfirmationAction } from "../hooks/useSubmitSettlementConfirmationAction";
import {
  settlementConfirmationActionSchema,
  type SettlementConfirmationActionFormValues,
} from "../schemas/settlementConfirmation.schema";
import type {
  ISettlementConfirmationActionPayload,
  SettlementConfirmationActionType,
} from "../types/settlementConfirmation.types";
import { trimOptionalValue } from "../utils/settlementConfirmation.utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialAction?: SettlementConfirmationActionType;
  initialSettlementId?: string | null;
  allowedActions?: readonly SettlementConfirmationActionType[];
  settlementAllowedActions?: readonly SettlementAction[];
  onSuccess: (settlementId: string) => void;
}

const DEFAULT_VALUES: SettlementConfirmationActionFormValues = {
  settlementId: "",
  transactionReference: "",
  note: "",
  reason: "",
};

const ACTION_DESCRIPTIONS: Record<SettlementConfirmationActionType, string> = {
  "mark-paid": "Confirm that you sent the payment.",
  "confirm-received": "Confirm that you received the payment.",
  "approve-manager-payment": "Approve the manager's payment request.",
  reject: "Reject the confirmation with a reason.",
  dispute: "Raise an issue with this settlement.",
};

export const SettlementConfirmationActionModal = ({
  isOpen,
  onClose,
  initialAction,
  initialSettlementId = null,
  allowedActions,
  settlementAllowedActions,
  onSuccess,
}: Props) => {
  const mySettlements = useMySettlements();
  const authoritativeActions = useMemo(() => {
    if (!initialSettlementId) {
      return settlementAllowedActions ?? allowedActions ?? [];
    }

    const record = mySettlements.data?.data.find(
      (item) => String(item.id) === String(initialSettlementId),
    );
    if (record?.allowedActions) {
      return record.allowedActions;
    }

    return settlementAllowedActions ?? allowedActions ?? [];
  }, [
    allowedActions,
    initialSettlementId,
    mySettlements.data,
    settlementAllowedActions,
  ]);

  const effectiveAllowedActions = useMemo<
    readonly SettlementConfirmationActionType[]
  >(() => {
    if (!initialSettlementId && allowedActions) {
      return allowedActions;
    }

    const requestActions: SettlementConfirmationActionType[] = [];
    const serverActions = authoritativeActions as readonly (
      | SettlementAction
      | SettlementConfirmationActionType
    )[];

    for (const serverAction of serverActions) {
      switch (serverAction) {
        case "MARK_PAID":
        case "mark-paid":
          if (!requestActions.includes("mark-paid"))
            requestActions.push("mark-paid");
          break;
        case "CONFIRM_RECEIVED":
        case "confirm-received":
          if (!requestActions.includes("confirm-received"))
            requestActions.push("confirm-received");
          break;
        case "ADMIN_APPROVE":
        case "approve-manager-payment":
          if (!requestActions.includes("approve-manager-payment"))
            requestActions.push("approve-manager-payment");
          break;
        case "REJECT":
        case "reject":
          if (!requestActions.includes("reject"))
            requestActions.push("reject");
          break;
        case "DISPUTE":
        case "dispute":
          if (!requestActions.includes("dispute"))
            requestActions.push("dispute");
          break;
      }
    }

    return requestActions;
  }, [allowedActions, authoritativeActions, initialSettlementId]);

  const [actionOverride, setActionOverride] =
    useState<SettlementConfirmationActionType | null>(null);
  const action =
    actionOverride &&
    effectiveAllowedActions.includes(actionOverride)
      ? actionOverride
      : initialAction &&
          effectiveAllowedActions.includes(initialAction)
        ? initialAction
        : effectiveAllowedActions[0] ?? null;
  const submitMutation = useSubmitSettlementConfirmationAction();
  const form = useForm<SettlementConfirmationActionFormValues>({
    resolver: zodResolver(settlementConfirmationActionSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        ...DEFAULT_VALUES,
        settlementId: initialSettlementId ?? "",
      });
    }
  }, [form, initialSettlementId, isOpen]);

  const handleSubmit = (values: SettlementConfirmationActionFormValues) => {
    if (!action) {
      form.setError("settlementId", {
        type: "required",
        message: "No authorized settlement action is available.",
      });
      return;
    }
    const settlementId = (initialSettlementId ?? values.settlementId).trim();
    const payload: ISettlementConfirmationActionPayload =
      action === "mark-paid"
        ? {
            transactionReference: trimOptionalValue(
              values.transactionReference,
            ),
            note: trimOptionalValue(values.note),
          }
        : action === "confirm-received"
          ? { note: trimOptionalValue(values.note) }
          : action === "approve-manager-payment"
            ? { note: trimOptionalValue(values.note) }
            : { reason: values.reason?.trim() ?? "" };

    if ((action === "reject" || action === "dispute") && !payload.reason) {
      form.setError("reason", {
        type: "required",
        message: "A reason is required for this action.",
      });
      return;
    }

    submitMutation.mutate(
      { settlementId, action, payload },
      {
        onSuccess: () => {
          form.reset(DEFAULT_VALUES);
          onSuccess(settlementId);
          onClose();
        },
      },
    );
  };

  const isPending = submitMutation.isPending;
  const isReasonRequired = action === "reject" || action === "dispute";
  const fieldError = isReasonRequired
    ? form.formState.errors.reason
    : form.formState.errors.note;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settlement Confirmation"
      size="lg"
    >
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
        <div className="flex items-start gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-theme-md bg-theme-brand/10 text-theme-brand">
            <ShieldCheck size={19} />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-theme-text">
              Verify your settlement
            </h3>
            <p className="text-xs leading-5 text-theme-text-muted">
              Choose an action and provide the required information. Your role
              and permissions will be verified by the server.
            </p>
          </div>
        </div>

        {effectiveAllowedActions.length > 1 && (
        <section className="space-y-2.5">
          <div>
            <h3 className="text-sm font-semibold text-theme-text">
              Select an action
            </h3>
            <p className="mt-1 text-xs text-theme-text-muted">
              Choose what you want to do with this settlement.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {effectiveAllowedActions.map((value) => {
              const selected = action === value;
              const destructive = value === "reject" || value === "dispute";

              return (
                <button
                  key={value}
                  type="button"
                  disabled={isPending}
                  aria-pressed={selected}
                  onClick={() => {
                    setActionOverride(value);
                    form.clearErrors();
                  }}
                  className={cn(
                    "relative flex min-h-20 flex-col items-start gap-1.5 rounded-theme-lg border p-2.5 text-left transition-all duration-200 sm:p-3",
                    selected
                      ? "border-theme-brand bg-theme-brand/5 ring-1 ring-theme-brand/20"
                      : "border-theme-border bg-theme-surface hover:border-theme-brand/40 hover:bg-theme-surface-hover",
                    isPending && "cursor-not-allowed opacity-60",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-xs font-semibold sm:text-sm",
                        selected
                          ? "text-theme-brand"
                          : destructive
                            ? "text-theme-danger"
                            : "text-theme-text",
                      )}
                    >
                      {SETTLEMENT_CONFIRMATION_ACTION_LABELS[value]}
                    </span>
                    {selected ? (
                      <CheckCircle2
                        size={16}
                        className="shrink-0 text-theme-brand"
                      />
                    ) : (
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-theme-border" />
                    )}
                  </div>
                  <p className="text-[11px] leading-4 text-theme-text-muted sm:text-xs">
                    {ACTION_DESCRIPTIONS[value]}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
        )}

        <section className="space-y-4 border-t border-theme-border pt-4">
          <div>
            <h3 className="text-sm font-semibold text-theme-text">
              Settlement information
            </h3>
            <p className="mt-1 text-xs text-theme-text-muted">
              Enter the settlement details below.
            </p>
          </div>

          {initialSettlementId ? (
            <div className="rounded-theme-md border border-theme-border bg-theme-surface p-3 text-sm text-theme-text">
              <span className="text-theme-text-muted">Settlement</span>
              <p className="mt-0.5 font-medium">{initialSettlementId}</p>
            </div>
          ) : (
            <FormInput<SettlementConfirmationActionFormValues>
              name="settlementId"
              control={form.control}
              getFieldState={form.getFieldState}
              label="Settlement ID"
              placeholder="Enter settlement ID"
              autoComplete="off"
              disabled={isPending}
              error={form.formState.errors.settlementId?.message}
              registration={form.register("settlementId")}
            />
          )}

          {action === "mark-paid" && (
            <FormInput<SettlementConfirmationActionFormValues>
              name="transactionReference"
              control={form.control}
              getFieldState={form.getFieldState}
              label="Transaction reference"
              placeholder="Enter payment transaction reference"
              disabled={isPending}
              error={form.formState.errors.transactionReference?.message}
              registration={form.register("transactionReference")}
            />
          )}

          <div className="space-y-2">
            <label
              htmlFor={
                isReasonRequired
                  ? "settlement-confirmation-reason"
                  : "settlement-confirmation-note"
              }
              className="block px-1 text-sm font-medium text-theme-text"
            >
              {isReasonRequired ? "Reason" : "Additional note"}
              {isReasonRequired ? (
                <span className="ml-1 text-theme-danger">*</span>
              ) : (
                <span className="ml-1 text-xs font-normal text-theme-text-muted">
                  (Optional)
                </span>
              )}
            </label>
            <Textarea
              id={
                isReasonRequired
                  ? "settlement-confirmation-reason"
                  : "settlement-confirmation-note"
              }
              placeholder={
                isReasonRequired
                  ? "Explain the issue clearly..."
                  : "Add a note for the other settlement party..."
              }
              disabled={isPending}
              aria-invalid={Boolean(fieldError)}
              {...form.register(isReasonRequired ? "reason" : "note")}
              className="min-h-24"
            />
            {fieldError && (
              <p role="alert" className="px-1 text-xs text-theme-danger">
                {fieldError.message}
              </p>
            )}
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-theme-md bg-theme-surface p-3">
          <CircleAlert size={16} className="mt-0.5 shrink-0 text-theme-info" />
          <p className="text-xs leading-5 text-theme-text-muted">
            Make sure the information is correct before submitting. This action
            will be recorded in the settlement history.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-theme-border pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="error"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="success"
            loading={isPending}
            disabled={isPending || !action}
          >
            {action
              ? SETTLEMENT_CONFIRMATION_ACTION_LABELS[action]
              : "No authorized action"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
