import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import {
  Controller,
  FormProvider,
  useForm,
  type DefaultValues,
} from "react-hook-form";

import { MemberSelector } from "@/shared/components/ui/MemberSelector";
import {
  BILL_PAYMENT_METHOD_OPTIONS as CURRENT_BILL_PAYMENT_METHOD_OPTIONS,
  normalizeBillPaymentMethod as normalizePaymentMethod,
} from "@/shared/constants/paymentMethod";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { FormSelect } from "@/shared/forms/FormSelect";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";
import {
  formatMonthName,
  getCurrentMonthYear,
  getYearOptions,
  MONTH_OPTIONS,
} from "@/shared/utils/date.utils";
import { toMoney, toNumber } from "@/shared/utils/form.utils";

import { useCreateCurrentBill } from "../hooks/useCreateCurrentBill";
import { useUpdateCurrentBill } from "../hooks/useUpdateCurrentBill";
import { useMonthlyCharges } from "@/modules/monthly-charge/hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES } from "@/modules/monthly-charge/types/monthlyCharge.types";
import {
  CURRENT_BILL_STATUS_OPTIONS,
  getCurrentBillSchema,
  type CurrentBillFormValues,
} from "../schemas/currentBill.schema";
import type { ICurrentBill } from "../types/currentBill.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentBill?: ICurrentBill;
}

const MONTH_SELECT_OPTIONS = MONTH_OPTIONS.map((month) => ({
  label: month.label,
  value: String(month.value),
}));

const getDefaultValues = (): DefaultValues<CurrentBillFormValues> => {
  const { month, year } = getCurrentMonthYear();

  return {
    userId: undefined,
    amount: undefined,
    paymentMethod: "cash",
    month,
    year,
    status: "paid",
  };
};

export const CurrentBillFormModal = ({
  isOpen,
  onClose,
  currentBill,
}: Props) => {
  const isEdit = Boolean(currentBill);
  const { can } = useRBAC();

  const createMutation = useCreateCurrentBill();
  const updateMutation = useUpdateCurrentBill();
  const { data: monthlyChargesData } = useMonthlyCharges();
  const currentBillCharge = monthlyChargesData?.data.find(
    (charge) => charge.code === MONTHLY_CHARGE_CODES.CURRENT_BILL,
  );

  const schema = useMemo(() => getCurrentBillSchema(isEdit), [isEdit]);

  const methods = useForm<CurrentBillFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues(),
  });

  const {
    control,
    handleSubmit,
    register,
    reset,
    setValue,
    getFieldState,
    formState: { dirtyFields, errors },
  } = methods;
  const yearOptions = useMemo(() => {
    const options = getYearOptions().map((option) => ({
      label: option.label,
      value: String(option.value),
    }));

    if (
      currentBill &&
      !options.some((option) => option.value === String(currentBill.year))
    ) {
      options.push({
        label: String(currentBill.year),
        value: String(currentBill.year),
      });
    }

    return options;
  }, [currentBill]);

  useEffect(() => {
    if (!isOpen) return;

    reset(
      currentBill
        ? {
            userId: currentBill.userId,
            amount: Number(currentBill.amount),
            paymentMethod: normalizePaymentMethod(currentBill.paymentMethod),
            month: currentBill.month,
            year: currentBill.year,
            status: currentBill.status,
          }
        : getDefaultValues(),
    );
  }, [isOpen, currentBill, reset]);

  useEffect(() => {
    if (!isOpen || currentBill || !currentBillCharge || dirtyFields.amount)
      return;
    setValue("amount", Number(currentBillCharge.amount), {
      shouldDirty: false,
      shouldValidate: true,
    });
  }, [isOpen, currentBill, currentBillCharge, dirtyFields.amount, setValue]);

  const permission = isEdit
    ? PERMISSIONS.CURRENT_BILL_UPDATE
    : PERMISSIONS.CURRENT_BILL_CREATE;

  if (!can(permission)) return null;

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = (values: CurrentBillFormValues) => {
    if (currentBill) {
      updateMutation.mutate(
        {
          id: currentBill.id,
          payload: {
            amount: toMoney(values.amount),
            status: values.status ?? currentBill.status,
          },
        },
        { onSuccess: onClose },
      );
      return;
    }

    if (values.userId === undefined) return;

    createMutation.mutate(
      {
        userId: values.userId,
        amount: toMoney(values.amount),
        paymentMethod: values.paymentMethod,
        month: values.month,
        year: values.year,
        status: values.status,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <FormProvider {...methods}>
      <RecordFormModal
        isOpen={isOpen}
        onClose={onClose}
        title={isEdit ? "Update Current Bill" : "Add Current Bill"}
        isEdit={isEdit}
        isPending={isPending}
        onSubmit={handleSubmit(onSubmit)}
        permission={permission}
      >
        {isEdit && currentBill ? (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-theme-border p-3 text-sm">
            <div>
              <p className="text-theme-text-muted">Billing month</p>
              <p className="font-medium">
                {formatMonthName(currentBill.month)} {currentBill.year}
              </p>
            </div>
            <div>
              <p className="text-theme-text-muted">Payment method</p>
              <p className="font-medium">{currentBill.paymentMethod}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="month"
              control={control}
              render={({ field }) => (
                <FormSelect<CurrentBillFormValues>
                  name="month"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Month"
                  value={String(field.value ?? "")}
                  options={MONTH_SELECT_OPTIONS}
                  error={errors.month?.message}
                  onChange={(event) =>
                    field.onChange(Number(event.target.value))
                  }
                />
              )}
            />

            <Controller
              name="year"
              control={control}
              render={({ field }) => (
                <FormSelect<CurrentBillFormValues>
                  name="year"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Year"
                  value={String(field.value ?? "")}
                  options={yearOptions}
                  error={errors.year?.message}
                  onChange={(event) =>
                    field.onChange(Number(event.target.value))
                  }
                />
              )}
            />
          </div>
        )}

        <FormInput<CurrentBillFormValues>
          name="amount"
          control={control}
          getFieldState={getFieldState}
          label="Amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          placeholder="Enter amount"
          showRequiredIndicator
          leftIcon={<span className="text-sm font-semibold">৳</span>}
          error={errors.amount?.message}
          registration={register("amount", { setValueAs: toNumber })}
        />

        <Controller
          name="status"
          control={control}
          render={({ field }) => (
            <FormSelect<CurrentBillFormValues>
              name="status"
              control={control}
              getFieldState={getFieldState}
              required
              label="Payment Status"
              value={field.value}
              options={[...CURRENT_BILL_STATUS_OPTIONS]}
              error={errors.status?.message}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />

        {!isEdit && (
          <>
            <Controller
              name="paymentMethod"
              control={control}
              render={({ field }) => (
                <FormSelect<CurrentBillFormValues>
                  name="paymentMethod"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Payment Method"
                  value={field.value}
                  options={[...CURRENT_BILL_PAYMENT_METHOD_OPTIONS]}
                  error={errors.paymentMethod?.message}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />

            {!isEdit && (
              <MemberSelector<CurrentBillFormValues>
                name="userId"
                label="Select Member"
              />
            )}
          </>
        )}
      </RecordFormModal>
    </FormProvider>
  );
};
