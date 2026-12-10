import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type DefaultValues,
} from "react-hook-form";

import { Input } from "@/shared/components/ui/Input";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { FormSelect } from "@/shared/forms/FormSelect";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { useAuthStore } from "@/modules/auth/store/auth.store";

import { useCreateSettlement } from "../hooks/useCreateSettlement";
import { useUpdateSettlement } from "../hooks/useUpdateSettlement";
import { useSubmitSettlementConfirmationAction } from "@/modules/settlement-confirmation/hooks/useSubmitSettlementConfirmationAction";
import {
  getSettlementSchema,
  SETTLEMENT_PAYMENT_METHOD_OPTIONS,
  type SettlementFormValues,
} from "../schemas/settlement.schema";
import type {
  ICreateSettlementDto,
  ISettlement,
  IUpdateSettlementDto,
} from "../types/settlement.types";
import type { IMonthlyCalculationMember } from "@/modules/monthly-calculation/types/monthlyCalculation.types";
import { createSettlementIdempotencyKey } from "../utils/settlement.idempotency";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settlement?: ISettlement | null;
  calculationMember?: IMonthlyCalculationMember | null;
}

// The server must ignore this and use its own value, it is only for the DTO type
const SETTLEMENT_CURRENCY = "BDT";

const DEFAULT_VALUES: DefaultValues<SettlementFormValues> = {
  memberId: undefined,
  payerId: undefined,
  payeeId: undefined,
  amount: undefined,
  paymentMethod: "CASH",
  transactionReference: "",
  note: "",
};

// Empty input -> undefined (valueAsNumber would give NaN)
const toNumber = (value: unknown): number | undefined =>
  value === "" || value === null || value === undefined
    ? undefined
    : Number(value);

const toMoney = (value: number) => Math.round(value * 100) / 100;

const toNullableText = (value?: string) => value?.trim() || null;

export const SettlementFormModal = ({
  isOpen,
  onClose,
  settlement,
  calculationMember,
}: Props) => {
  const isEdit = Boolean(settlement);
  const { can } = useRBAC();
  const currentUserId = useAuthStore((state) => state.user?.id);

  const createMutation = useCreateSettlement();
  const updateMutation = useUpdateSettlement();
  const confirmationMutation = useSubmitSettlementConfirmationAction();

  const schema = useMemo(() => getSettlementSchema(isEdit), [isEdit]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    getFieldState,
    formState: { errors, dirtyFields },
  } = useForm<SettlementFormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const paymentMethod = useWatch({ control, name: "paymentMethod" });

  // Fill the form every time the modal opens
  useEffect(() => {
    if (!isOpen) return;

    reset(
      calculationMember && currentUserId
        ? {
            memberId: calculationMember.userId,
            payerId: currentUserId,
            payeeId: calculationMember.userId,
            amount: Math.abs(calculationMember.balance),
            paymentMethod: "CASH",
            transactionReference: "",
            note: "",
          }
        : settlement
          ? {
              memberId: settlement.memberId,
              payerId: settlement.payerId,
              payeeId: settlement.payeeId,
              amount: Number(settlement.amount),
              paymentMethod: settlement.paymentMethod,
              transactionReference: settlement.transactionReference ?? "",
              note: settlement.note ?? "",
            }
          : DEFAULT_VALUES,
    );
  }, [calculationMember, currentUserId, isOpen, settlement, reset]);

  const permission = isEdit
    ? PERMISSIONS.SETTLEMENT_UPDATE
    : PERMISSIONS.SETTLEMENT_CREATE;

  // All hooks are above this line, so the early return is safe
  if (!can(permission)) return null;

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    confirmationMutation.isPending;
  const showReference = paymentMethod !== "CASH";

  const onSubmit = (values: SettlementFormValues) => {
    // Cash has no transaction reference
    const transactionReference =
      values.paymentMethod === "CASH"
        ? null
        : toNullableText(values.transactionReference);

    if (settlement) {
      // Only the reference and the note can change after a settlement is created
      const payload: IUpdateSettlementDto = {
        ...(dirtyFields.transactionReference && { transactionReference }),
        ...(dirtyFields.note && { note: toNullableText(values.note) }),
      };

      if (Object.keys(payload).length === 0) {
        onClose();
        return;
      }

      updateMutation.mutate(
        { id: settlement.id, payload },
        { onSuccess: onClose },
      );
      return;
    }

    // The schema already guarantees these, this only narrows the types
    if (
      values.memberId === undefined ||
      values.payerId === undefined ||
      values.payeeId === undefined
    ) {
      return;
    }

    const payload: ICreateSettlementDto = {
      memberId: values.memberId,
      payerId: values.payerId,
      payeeId: values.payeeId,
      amount: toMoney(values.amount),
      currency: SETTLEMENT_CURRENCY,
      paymentMethod: values.paymentMethod,
      transactionReference,
      idempotencyKey: createSettlementIdempotencyKey("manager-create"),
      note: toNullableText(values.note),
    };

    createMutation.mutate(payload, {
      onSuccess: (response) => {
        if (!calculationMember) {
          onClose();
          return;
        }

        confirmationMutation.mutate(
          {
            settlementId: response.data.id,
            action: "mark-paid",
            payload: { note: "Payment initiated from monthly calculation." },
          },
          { onSuccess: onClose },
        );
      },
    });
  };

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex flex-col">
          <span>{isEdit ? "Edit Settlement" : "Create Settlement"}</span>
          <span className="text-xs font-normal text-theme-muted">
            {calculationMember?.name ?? settlement?.member?.name}
          </span>
        </div>
      }
      isEdit={isEdit}
      isPending={isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={permission}
    >
      {!isEdit && !calculationMember && (
        <>
          <FormInput<SettlementFormValues>
            name="memberId"
            control={control}
            getFieldState={getFieldState}
            label="Member ID"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            error={errors.memberId?.message}
            registration={register("memberId", { setValueAs: toNumber })}
          />

          <FormInput<SettlementFormValues>
            name="payerId"
            control={control}
            getFieldState={getFieldState}
            label="Payer ID"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            error={errors.payerId?.message}
            registration={register("payerId", { setValueAs: toNumber })}
          />

          <FormInput<SettlementFormValues>
            name="payeeId"
            control={control}
            getFieldState={getFieldState}
            label="Payee ID"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            error={errors.payeeId?.message}
            registration={register("payeeId", { setValueAs: toNumber })}
          />
        </>
      )}

      {!isEdit && calculationMember && (
        <div className="grid gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-3 sm:grid-cols-3">
          <Input label="Member ID" readOnly value={calculationMember.userId} />
          <Input label="Payer ID" readOnly value={currentUserId ?? "—"} />
          <Input label="Payee ID" readOnly value={calculationMember.userId} />
        </div>
      )}
      {isEdit ? (
        <div className="grid gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-3 sm:grid-cols-2">
          <Input label="Amount" readOnly value={settlement?.amount ?? ""} />
          <Input
            label="Payment Method"
            readOnly
            value={settlement?.paymentMethod ?? ""}
          />
        </div>
      ) : (
        <>
          <FormInput<SettlementFormValues>
            name="amount"
            readOnly
            showRequiredIndicator
            control={control}
            getFieldState={getFieldState}
            label="Amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            error={errors.amount?.message}
            registration={register("amount", { setValueAs: toNumber })}
          />

          <Controller
            name="paymentMethod"
            control={control}
            render={({ field }) => (
              <FormSelect<SettlementFormValues>
                name="paymentMethod"
                control={control}
                getFieldState={getFieldState}
                label="Payment Method"
                options={[...SETTLEMENT_PAYMENT_METHOD_OPTIONS]}
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
                error={errors.paymentMethod?.message}
              />
            )}
          />
        </>
      )}

      {showReference && (
        <FormInput<SettlementFormValues>
          name="transactionReference"
          control={control}
          getFieldState={getFieldState}
          label="Transaction Reference"
          placeholder="Enter transaction reference (optional)"
          autoComplete="off"
          error={errors.transactionReference?.message}
          registration={register("transactionReference")}
        />
      )}

      <FormInput<SettlementFormValues>
        name="note"
        control={control}
        getFieldState={getFieldState}
        label="Note"
        placeholder="Add a note (optional)"
        autoComplete="off"
        error={errors.note?.message}
        registration={register("note")}
      />
    </RecordFormModal>
  );
};
