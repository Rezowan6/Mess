import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Modal } from "@/shared/components/ui/Modal";
import { Select } from "@/shared/components/ui/Select";
import { Textarea } from "@/shared/components/ui/Textarea";

import { useCancelSettlement } from "../hooks/useCancelSettlement";
import { useResolveSettlementDispute } from "../hooks/useResolveSettlementDispute";
import type {
  ISettlement,
  SettlementResolutionOutcome,
} from "../types/settlement.types";
import type { SettlementActionMode } from "./SettlementActions";

interface Props {
  settlement: ISettlement | null;
  mode: SettlementActionMode | null;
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
  onClose,
}: Props) => {
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [outcome, setOutcome] =
    useState<SettlementResolutionOutcome>("VERIFIED_COMPLETED");

  const cancelMutation = useCancelSettlement();
  const resolveMutation = useResolveSettlementDispute();

  const isPending = cancelMutation.isPending || resolveMutation.isPending;

  useEffect(() => {
    if (settlement && mode) {
      setReason("");
      setReference("");
      setOutcome("VERIFIED_COMPLETED");
    }
  }, [settlement, mode]);

  if (!settlement || !mode) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedReason = reason.trim();

    if (!normalizedReason || normalizedReason.length > 2000) return;

    if (mode === "cancel") {
      cancelMutation.mutate(
        {
          id: settlement.id,
          reason: normalizedReason,
        },
        { onSuccess: onClose },
      );

      return;
    }

    // The server decides when a reference is required and says so in its error
    resolveMutation.mutate(
      {
        id: settlement.id,
        outcome,
        reason: normalizedReason,
        reference: reference.trim(),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      isOpen={Boolean(settlement && mode)}
      onClose={onClose}
      title={
        mode === "cancel"
          ? `Cancel Settlement #${settlement.id}`
          : `Resolve Settlement #${settlement.id}`
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
              label="Evidence reference"
              placeholder="Transaction or refund reference (required when money moved)"
              autoComplete="off"
              maxLength={150}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          </>
        )}

        <Textarea
          label="Reason"
          rows={4}
          maxLength={2000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={
            mode === "cancel"
              ? "Explain why this settlement is being cancelled..."
              : "Explain the dispute resolution..."
          }
        />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="error"
            disabled={isPending}
            onClick={onClose}
          >
            Close
          </Button>

          <Button
            type="submit"
            variant="primary"
            loading={isPending}
            disabled={!reason.trim() || isPending}
          >
            {mode === "cancel" ? "Cancel Settlement" : "Resolve Dispute"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
