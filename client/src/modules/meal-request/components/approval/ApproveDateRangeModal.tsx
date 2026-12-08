import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/shared/components/ui/Button/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { FormInput } from "@/shared/forms/FormInput";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { getLocalDate } from "@/shared/utils/date.utils";

import {
  approveDateRangeSchema,
  type ApproveDateRangeValues,
} from "../../schemas/approveDateRange.schema";
import type { IMyPendingMealReq } from "../../types/mealRequest.types";
import {
  filterByPeriod,
  summarizeRequests,
  type ApprovalSummary,
} from "../../utils/mealRequestApproval.summary";
import { ApprovalSummaryStats } from "./ApprovalSummaryStats";

interface Props {
  requests: IMyPendingMealReq[];
  /** True while another approval job is running or being queued */
  isBlocked: boolean;
  onSubmit: (values: ApproveDateRangeValues, summary: ApprovalSummary) => void;
  onClose: () => void;
}

// Mount this modal only while it is open (like the deposit modal), so it always starts with today
export const ApproveDateRangeModal = ({
  requests,
  isBlocked,
  onSubmit,
  onClose,
}: Props) => {
  // Hidden (not unmounted) while the confirm modal is open, so modals never stack.
  // The chosen dates stay, and the form comes back if the user cancels the confirm.
  const isConfirmOpen = useConfirmStore((state) => state.isOpen);

  const today = getLocalDate();

  const {
    register,
    handleSubmit,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<ApproveDateRangeValues>({
    resolver: zodResolver(approveDateRangeSchema),
    defaultValues: { fromDate: today, toDate: today },
  });

  const [fromDate, toDate] = useWatch({
    control,
    name: ["fromDate", "toDate"],
  });

  const isRangeValid = approveDateRangeSchema.safeParse({
    fromDate,
    toDate,
  }).success;

  const summary = useMemo(
    () =>
      isRangeValid
        ? summarizeRequests(
            filterByPeriod(
              requests,
              { type: "range", fromDate, toDate },
              today,
            ),
          )
        : null,
    [isRangeValid, requests, fromDate, toDate, today],
  );

  const canSubmit = Boolean(summary && summary.requestCount > 0) && !isBlocked;

  const submit = handleSubmit((values) => {
    if (!summary || summary.requestCount === 0 || isBlocked) return;

    onSubmit(values, summary);
  });

  return (
    <Modal
      isOpen={!isConfirmOpen}
      onClose={onClose}
      title="Approve by Date Range"
    >
      <form onSubmit={submit} className="space-y-5">
        <p className="text-sm text-theme-text-muted">
          Queue approval for pending requests within an inclusive date range.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <FormInput<ApproveDateRangeValues>
            name="fromDate"
            control={control}
            getFieldState={getFieldState}
            id="approval-from-date"
            type="date"
            label="From date"
            max={toDate || undefined}
            error={errors.fromDate?.message}
            registration={register("fromDate")}
          />

          <FormInput<ApproveDateRangeValues>
            name="toDate"
            control={control}
            getFieldState={getFieldState}
            id="approval-to-date"
            type="date"
            label="To date"
            min={fromDate || undefined}
            error={errors.toDate?.message}
            registration={register("toDate")}
          />
        </div>

        {summary && <ApprovalSummaryStats summary={summary} />}

        <p className="text-xs text-theme-text-muted">
          Requests dated after today cannot be approved yet, so they are not
          counted here.
        </p>

        {isBlocked && (
          <p role="status" className="text-sm text-theme-warning">
            An approval job is already running. Please wait until it finishes.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="success" onClick={onClose}>
            Cancel
          </Button>

          <Button type="submit" variant="error" disabled={!canSubmit}>
            Review and queue
          </Button>
        </div>
      </form>
    </Modal>
  );
};
