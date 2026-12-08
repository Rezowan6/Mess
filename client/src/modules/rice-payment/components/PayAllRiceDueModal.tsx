import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, type DefaultValues } from "react-hook-form";

import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import {
  getPaymentMethodLabel,
  RICE_PAYMENT_METHOD_OPTIONS,
} from "@/shared/constants/paymentMethod";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { FormInput } from "@/shared/forms/FormInput";
import { FormSelect } from "@/shared/forms/FormSelect";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { getLocalDate } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";

import { useBulkSettleRiceDue } from "../hooks/useBulkSettleRiceDue";
import {
  bulkSettleRiceDueSchema,
  type BulkSettleRiceDueFormValues,
} from "../schemas/bulkSettleRiceDue.schema";
import type { RicePaymentMethodValue } from "../types/ricePayment.types";

interface PayAllRiceDueModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Display only. The backend recalculates the real outstanding balance. */
  totalDue: number;
  /** Display only. Number of purchases with remaining due. */
  dueCount: number;
}

// A function, so the date is read every time the modal opens, not once when the file loads
const getDefaultValues = (): DefaultValues<BulkSettleRiceDueFormValues> => ({
  paymentMethod: "CASH",
  paymentDate: getLocalDate(),
  note: "",
});

export const PayAllRiceDueModal = ({
  isOpen,
  onClose,
  totalDue,
  dueCount,
}: PayAllRiceDueModalProps) => {
  const hasDue = totalDue > 0 && dueCount > 0;

  const {
    register,
    handleSubmit,
    reset,
    control,
    getFieldState,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BulkSettleRiceDueFormValues>({
    resolver: zodResolver(bulkSettleRiceDueSchema),
    defaultValues: getDefaultValues(),
  });

  const paymentMethod = watch("paymentMethod");

  const bulkSettle = useBulkSettleRiceDue();

  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);
  const isConfirmOpen = useConfirmStore((state) => state.isOpen);

  // Reset every time the modal opens
  useEffect(() => {
    if (!isOpen) return;

    reset(getDefaultValues());
  }, [isOpen, reset]);

  const onSubmit = (values: BulkSettleRiceDueFormValues) => {
    if (!hasDue) return;

    openConfirm({
      title: "Pay All Rice Due",
      message: (
        <RecordDeleteMessage
          description="Are you sure you want to pay the total due for these rice purchases? This cannot be undone in one step."
          details={[
            {
              label: "Total Due",
              value: formatTaka(totalDue),
              highlight: true,
            },
            {
              label: "Purchases",
              value: `${dueCount} rice ${dueCount === 1 ? "purchase" : "purchases"}`,
            },
            {
              label: "Payment Method",
              value: getPaymentMethodLabel(values.paymentMethod),
            },
          ]}
        />
      ),
      onConfirm: async () => {
        try {
          setLoading(true);
          await bulkSettle.mutateAsync(values);
          onClose();
        } catch {
          // Error toast is handled by the mutation hook
        } finally {
          setLoading(false);
        }
      },
    });
  };

  return (
    <Modal
      // Hidden (not unmounted) while the confirm modal is open, so modals never stack
      isOpen={isOpen && !isConfirmOpen}
      onClose={onClose}
      title="Pay All Rice Due"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="rounded-theme-md bg-theme-info-soft p-3 text-sm">
          <div className="flex justify-between text-theme-text-muted">
            <span>Total outstanding due</span>

            <span className="font-semibold text-theme-danger">
              {formatTaka(totalDue)}
            </span>
          </div>

          <div className="mt-2 flex justify-between text-theme-text-muted">
            <span>Purchases with due</span>

            <span className="font-medium text-theme-text">{dueCount}</span>
          </div>
        </div>

        <div className="rounded-theme-md bg-theme-warning-soft p-3 text-sm text-theme-warning">
          This will settle <strong>all outstanding rice dues</strong> for the
          current meal session. A separate payment will be recorded for each
          purchase.
        </div>

        <FormSelect<BulkSettleRiceDueFormValues>
          name="paymentMethod"
          control={control}
          getFieldState={getFieldState}
          label="Payment Method"
          options={[...RICE_PAYMENT_METHOD_OPTIONS]}
          placeholder="Select payment method"
          value={paymentMethod}
          error={errors.paymentMethod?.message}
          onChange={(event) =>
            setValue(
              "paymentMethod",
              event.target.value as RicePaymentMethodValue,
              {
                shouldValidate: true,
                shouldDirty: true,
              },
            )
          }
        />

        <FormInput<BulkSettleRiceDueFormValues>
          name="paymentDate"
          control={control}
          getFieldState={getFieldState}
          label="Payment Date"
          type="date"
          // A payment cannot be recorded for a future day
          max={getLocalDate()}
          error={errors.paymentDate?.message}
          registration={register("paymentDate")}
        />

        <FormInput<BulkSettleRiceDueFormValues>
          name="note"
          control={control}
          getFieldState={getFieldState}
          label="Note (optional)"
          placeholder="Enter payment note"
          error={errors.note?.message}
          registration={register("note")}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="error"
            onClick={onClose}
            disabled={bulkSettle.isPending}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="success"
            disabled={!hasDue || bulkSettle.isPending}
          >
            {bulkSettle.isPending ? "Saving..." : "Pay All Due"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
