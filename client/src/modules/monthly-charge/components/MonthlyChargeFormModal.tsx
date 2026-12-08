import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { useCreateMonthlyCharge } from "../hooks/useCreateMonthlyCharge";
import { useUpdateMonthlyCharge } from "../hooks/useUpdateMonthlyCharge";
import {
  monthlyChargeSchema,
  type MonthlyChargeFormValues,
} from "../schemas/monthlyCharge.schema";
import {
  MONTHLY_CHARGE_CODES,
  type IMonthlyCharge,
  type MonthlyChargeCode,
} from "../types/monthlyCharge.types";

interface MonthlyChargeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: MonthlyChargeCode;
  charge?: IMonthlyCharge;
}

const DEFAULT_NAMES: Record<MonthlyChargeCode, string> = {
  current_bill: "Current Bill",
  khala_bill: "Khala Bill",
};

const DEFAULT_DESCRIPTIONS: Record<MonthlyChargeCode, string> = {
  current_bill: "Standard monthly current/electricity bill per member.",
  khala_bill: "Standard monthly Khala bill per member.",
};

export const MonthlyChargeFormModal = ({
  isOpen,
  onClose,
  code,
  charge,
}: MonthlyChargeFormModalProps) => {
  const { can } = useRBAC();
  const createMutation = useCreateMonthlyCharge();
  const updateMutation = useUpdateMonthlyCharge();
  const isEdit = Boolean(charge);
  const permission =
    code === MONTHLY_CHARGE_CODES.CURRENT_BILL
      ? isEdit
        ? PERMISSIONS.CURRENT_BILL_UPDATE
        : PERMISSIONS.CURRENT_BILL_CREATE
      : isEdit
        ? PERMISSIONS.KHALA_BILL_UPDATE
        : PERMISSIONS.KHALA_BILL_CREATE;

  const {
    register,
    handleSubmit,
    reset,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<MonthlyChargeFormValues>({
    resolver: zodResolver(monthlyChargeSchema),
    defaultValues: {
      name: DEFAULT_NAMES[code],
      amount: 0,
      description: DEFAULT_DESCRIPTIONS[code],
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    reset(
      charge
        ? {
            name: charge.name,
            amount: Number(charge.amount),
            description: charge.description ?? "",
          }
        : {
            name: DEFAULT_NAMES[code],
            amount: 0,
            description: DEFAULT_DESCRIPTIONS[code],
          },
    );
  }, [isOpen, charge, code, reset]);

  if (!can(permission)) return null;

  const onSubmit = (values: MonthlyChargeFormValues) => {
    const payload = {
      name: values.name.trim(),
      amount: values.amount,
      description: values.description?.trim() ?? "",
    };

    if (charge) {
      updateMutation.mutate({ id: charge.id, payload }, { onSuccess: onClose });
      return;
    }

    createMutation.mutate({ ...payload, code }, { onSuccess: onClose });
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEdit
          ? `Update ${charge?.name ?? "Monthly Charge"}`
          : `Configure ${DEFAULT_NAMES[code]}`
      }
      isEdit={isEdit}
      isPending={isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={permission}
    >
      <FormInput<MonthlyChargeFormValues>
        name="name"
        control={control}
        getFieldState={getFieldState}
        label="Charge Name"
        placeholder="Enter charge name"
        showRequiredIndicator
        error={errors.name?.message}
        registration={register("name")}
      />
      <FormInput<MonthlyChargeFormValues>
        name="amount"
        control={control}
        getFieldState={getFieldState}
        label="Monthly Amount"
        type="number"
        min="0"
        max="99999999.99"
        step="0.01"
        showRequiredIndicator
        leftIcon={<span className="text-sm font-semibold">৳</span>}
        placeholder="Enter monthly amount"
        error={errors.amount?.message}
        registration={register("amount", { valueAsNumber: true })}
      />
      <FormInput<MonthlyChargeFormValues>
        name="description"
        control={control}
        getFieldState={getFieldState}
        label="Description (optional)"
        placeholder="What is this charge for?"
        error={errors.description?.message}
        registration={register("description")}
      />
      <p className="text-xs text-theme-text-muted">
        This amount is a reusable default for future monthly bills. Updating it
        does not change bills already created.
      </p>
    </RecordFormModal>
  );
};
