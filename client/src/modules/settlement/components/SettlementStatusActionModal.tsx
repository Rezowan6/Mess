import { useState, type FormEvent } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Modal } from "@/shared/components/ui/Modal";
import { Select } from "@/shared/components/ui/Select";
import { Textarea } from "@/shared/components/ui/Textarea";

import { useCancelSettlement } from "../hooks/useCancelSettlement";
import { useResolveSettlementDispute } from "../hooks/useResolveSettlementDispute";
import { useEscalateSettlementDispute } from "../hooks/useEscalateSettlementDispute";
import { useCreateNewSettlementAttempt } from "../hooks/useCreateNewSettlementAttempt";
import type {
  ISettlement,
  SettlementResolutionOutcome,
} from "../types/settlement.types";
import type { SettlementActionMode } from "./SettlementActions";

interface Props {
  settlement: ISettlement | null;
  mode: SettlementActionMode | null;
  idempotencyKey?: string;
  onClose: () => void;
}

const OUTCOME_OPTIONS: { label: string; value: SettlementResolutionOutcome }[] =
  [
    {
      label: "Payment verified, complete settlement",
      value: "VERIFIED_COMPLETED",
    },
    {
      label: "No payment was made, cancel settlement",
      value: "CANCELLED_NO_PAYMENT",
    },
    {
      label: "Refunded or reversed, cancel settlement",
      value: "REFUNDED_OR_REVERSED",
    },
  ];

export const SettlementStatusActionModal = ({
  settlement,
  mode,
  idempotencyKey,
  onClose,
}: Props) => {
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [outcome, setOutcome] =
    useState<SettlementResolutionOutcome>("VERIFIED_COMPLETED");

  const cancelMutation = useCancelSettlement();
  const resolveMutation = useResolveSettlementDispute();
  const escalateMutation = useEscalateSettlementDispute();
  const newAttemptMutation = useCreateNewSettlementAttempt();

  const isPending =
    cancelMutation.isPending ||
    resolveMutation.isPending ||
    escalateMutation.isPending ||
    newAttemptMutation.isPending;

  const referenceRequired =
    mode === "resolve" &&
    (outcome === "VERIFIED_COMPLETED" ||
      outcome === "REFUNDED_OR_REVERSED");

  const reasonLabel =
    mode === "escalate"
      ? "Escalation reason"
      : mode === "resolve"
        ? "Resolution reason"
        : "Cancellation reason";

  if (!settlement || !mode) return null;

  const handleClose = () => {
    setReason("");
    setReference("");
    setOutcome("VERIFIED_COMPLETED");
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedReason = reason.trim();

    if (mode !== "new-attempt" && (!normalizedReason || normalizedReason.length > 2000)) return;

    if (mode === "cancel") {
      cancelMutation.mutate(
        {
          id: settlement.id,
          reason: normalizedReason,
        },
        { onSuccess: handleClose },
      );

      return;
    }

    if (mode === "new-attempt") {
      if (!idempotencyKey) return;
      newAttemptMutation.mutate(
        { settlementId: settlement.id, idempotencyKey },
        { onSuccess: handleClose },
      );
      return;
    }

    if (mode === "escalate") {
      escalateMutation.mutate(
        {
          id: settlement.id,
          reason: normalizedReason,
        },
        { onSuccess: handleClose },
      );
      return;
    }

    if (referenceRequired && !reference.trim()) return;

    resolveMutation.mutate(
      {
        id: settlement.id,
        outcome,
        reason: normalizedReason,
        reference: reference.trim(),
      },
      { onSuccess: handleClose },
    );
  };

  return (
    <Modal
      isOpen={Boolean(settlement && mode)}
      onClose={handleClose}
      title={
        mode === "cancel"
          ? `Cancel Settlement #${settlement.id}`
          : mode === "new-attempt"
            ? `Create New Attempt #${settlement.id}`
          : mode === "escalate"
            ? `Escalate Settlement #${settlement.id}`
            : `Resolve Settlement #${settlement.id}`
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "new-attempt" && (
          <p className="rounded-theme-md border border-theme-border bg-theme-surface-hover p-3 text-sm text-theme-text-muted">
            Create a new active settlement attempt for this settlement chain.
          </p>
        )}

        {mode === "resolve" && (
          <>
            <Select
              label="Resolution outcome"
              value={outcome}
              onChange={(event) =>
                setOutcome(event.target.value as SettlementResolutionOutcome)
              }
              options={OUTCOME_OPTIONS}
            />

            <Input
              label={
                referenceRequired
                  ? "Evidence reference (required)"
                  : "Evidence reference (optional)"
              }
              placeholder={
                referenceRequired
                  ? "Transaction or refund reference"
                  : "Transaction or refund reference"
              }
              required={referenceRequired}
              aria-invalid={referenceRequired && !reference.trim()}
              autoComplete="off"
              maxLength={150}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          </>
        )}

        {mode !== "new-attempt" && (
          <Textarea
            label={reasonLabel}
          rows={4}
          maxLength={2000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={
            mode === "cancel"
              ? "Explain why this settlement is being cancelled..."
              : mode === "escalate"
                ? "Explain why this disputed settlement needs escalation..."
                : "Explain the dispute resolution..."
          }
          />
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="error"
            disabled={isPending}
            onClick={handleClose}
          >
            Close
          </Button>

          <Button
            type="submit"
            variant="primary"
            loading={isPending}
            disabled={
              (mode !== "new-attempt" && !reason.trim()) ||
              isPending ||
              (mode === "new-attempt" && !idempotencyKey) ||
              (referenceRequired && !reference.trim())
            }
          >
            {mode === "cancel"
              ? "Cancel Settlement"
              : mode === "new-attempt"
                ? "Create New Attempt"
              : mode === "escalate"
                ? "Escalate Dispute"
                : "Resolve Dispute"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
