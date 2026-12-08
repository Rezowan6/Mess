import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import {
  Controller,
  FormProvider,
  useForm,
  type DefaultValues,
} from "react-hook-form";
import { MemberSelector } from "@/shared/components/ui/MemberSelector";
import { PERMISSIONS } from "@/shared/constants/permissions";
import {
  BILL_PAYMENT_METHOD_OPTIONS as KHALA_BILL_PAYMENT_METHOD_OPTIONS,
  normalizeBillPaymentMethod as normalizePaymentMethod,
} from "@/shared/constants/paymentMethod";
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
import { useCreateKhalaBill } from "../hooks/useCreateKhalaBill";
import { useMonthlyCharges } from "@/modules/monthly-charge/hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES } from "@/modules/monthly-charge/types/monthlyCharge.types";
import { useUpdateKhalaBill } from "../hooks/useUpdateKhalaBill";
import {
  getKhalaBillSchema,
  KHALA_BILL_STATUS_OPTIONS,
  type KhalaBillFormValues,
} from "../schemas/khalaBill.schema";
import type { IKhalaBill } from "../types/khalaBill.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  khalaBill?: IKhalaBill;
}
const monthOptions = MONTH_OPTIONS.map((month) => ({
  label: month.label,
  value: String(month.value),
}));
const defaults = (): DefaultValues<KhalaBillFormValues> => {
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
export const KhalaBillFormModal = ({ isOpen, onClose, khalaBill }: Props) => {
  const isEdit = Boolean(khalaBill);
  const { can } = useRBAC();
  const createMutation = useCreateKhalaBill();
  const updateMutation = useUpdateKhalaBill();
  const { data: monthlyChargesData } = useMonthlyCharges();
  const khalaBillCharge = monthlyChargesData?.data.find(
    (charge) => charge.code === MONTHLY_CHARGE_CODES.KHALA_BILL,
  );
  const schema = useMemo(() => getKhalaBillSchema(isEdit), [isEdit]);
  const methods = useForm<KhalaBillFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults(),
  });
  const {
    control,
    handleSubmit,
    register,
    reset,
    setValue,
    getFieldState,
    formState: { errors, dirtyFields },
  } = methods;
  const yearOptions = useMemo(() => {
    const options = getYearOptions().map((option) => ({
      label: option.label,
      value: String(option.value),
    }));
    if (
      khalaBill &&
      !options.some((option) => option.value === String(khalaBill.year))
    ) {
      options.push({
        label: String(khalaBill.year),
        value: String(khalaBill.year),
      });
    }
    return options;
  }, [khalaBill]);

  useEffect(() => {
    if (!isOpen) return;
    reset(
      khalaBill
        ? {
            userId: khalaBill.userId,
            amount: Number(khalaBill.amount),
            paymentMethod: normalizePaymentMethod(khalaBill.paymentMethod),
            month: khalaBill.month,
            year: khalaBill.year,
            status: khalaBill.status,
          }
        : defaults(),
    );
  }, [isOpen, khalaBill, reset]);

  useEffect(() => {
    if (!isOpen || khalaBill || !khalaBillCharge || dirtyFields.amount) return;
    setValue("amount", Number(khalaBillCharge.amount), {
      shouldDirty: false,
      shouldValidate: true,
    });
  }, [isOpen, khalaBill, khalaBillCharge, dirtyFields.amount, setValue]);

  const permission = isEdit
    ? PERMISSIONS.KHALA_BILL_UPDATE
    : PERMISSIONS.KHALA_BILL_CREATE;
  if (!can(permission)) return null;

  const onSubmit = (values: KhalaBillFormValues) => {
    if (khalaBill) {
      // Backend validation allows only amount and status to change.
      updateMutation.mutate(
        {
          id: khalaBill.id,
          payload: {
            amount: toMoney(values.amount),
            status: values.status ?? khalaBill.status,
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
        title={isEdit ? "Update Khala Bill" : "Add Khala Bill"}
        isEdit={isEdit}
        isPending={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSubmit(onSubmit)}
        permission={permission}
      >
        {isEdit && khalaBill ? (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-theme-border p-3 text-sm">
            <div>
              <p className="text-theme-text-muted">Billing month</p>
              <p className="font-medium">
                {formatMonthName(khalaBill.month)} {khalaBill.year}
              </p>
            </div>
            <div>
              <p className="text-theme-text-muted">Payment method</p>
              <p className="font-medium">{khalaBill.paymentMethod}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="month"
              control={control}
              render={({ field }) => (
                <FormSelect<KhalaBillFormValues>
                  name="month"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Month"
                  value={String(field.value ?? "")}
                  options={monthOptions}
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
                <FormSelect<KhalaBillFormValues>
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
        <FormInput<KhalaBillFormValues>
          name="amount"
          control={control}
          getFieldState={getFieldState}
          label="Amount"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Enter amount"
          showRequiredIndicator
          leftIcon={<span className="text-sm font-semibold">৳</span>}
          error={errors.amount?.message}
          registration={register("amount", { setValueAs: toNumber })}
        />
        {isEdit ? (
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <FormSelect<KhalaBillFormValues>
                name="status"
                control={control}
                getFieldState={getFieldState}
                required
                label="Payment Status"
                value={field.value ?? khalaBill?.status ?? "pending"}
                options={[...KHALA_BILL_STATUS_OPTIONS]}
                error={errors.status?.message}
                onChange={(event) => field.onChange(event.target.value)}
              />
            )}
          />
        ) : (
          <>
            <Controller
              name="paymentMethod"
              control={control}
              render={({ field }) => (
                <FormSelect<KhalaBillFormValues>
                  name="paymentMethod"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Payment Method"
                  value={field.value}
                  options={[...KHALA_BILL_PAYMENT_METHOD_OPTIONS]}
                  error={errors.paymentMethod?.message}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <FormSelect<KhalaBillFormValues>
                  name="status"
                  control={control}
                  getFieldState={getFieldState}
                  required
                  label="Payment Status"
                  value={field.value}
                  options={[...KHALA_BILL_STATUS_OPTIONS]}
                  error={errors.status?.message}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />
            {!isEdit && (
              <MemberSelector<KhalaBillFormValues>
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
