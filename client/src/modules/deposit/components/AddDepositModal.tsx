import { Fragment, useEffect } from "react";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { useCreateDeposit } from "../hooks/useCreateDeposit";
import { useUpdateDeposit } from "../hooks/useUpdateDeposit";

import { useRBAC } from "@/shared/hooks/useRBAC";

import { Input } from "@/shared/components/ui/Input";

import { PERMISSIONS } from "@/shared/constants/permissions";

import {
  DEPOSIT_PAYMENT_METHOD_OPTIONS,
  depositSchema,
  isMobileBankingMethod,
  type DepositFormValues,
} from "../schemas/deposit.schema";

import { ActionLink } from "@/shared/components/ui/ActionLink";
import { MemberSelector } from "@/shared/components/ui/MemberSelector";
import { Select } from "@/shared/components/ui/Select";
import { ROUTES } from "@/shared/constants/routes";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { getLocalDate } from "@/shared/utils/date.utils";
import { depositFields } from "../configs/depositFields";
import type { DepositPaymentMethod, IDeposit } from "../types/deposit.types";

interface Props {
  isOpen: boolean;

  onClose: () => void;

  deposit?: IDeposit;
}

const getEmptyValues = (): DepositFormValues => ({
  memberId: undefined as unknown as number,
  amount: undefined as unknown as number,
  paymentMethod: "cash",
  depositDate: getLocalDate(),
  trxId: "",
  note: "",
});

export const AddDepositModal = ({ isOpen, onClose, deposit }: Props) => {
  const { can } = useRBAC();

  const createMutation = useCreateDeposit();

  const updateMutation = useUpdateDeposit();

  const isEdit = !!deposit;

  const methods = useForm<DepositFormValues>({
    resolver: zodResolver(depositSchema),
    defaultValues: getEmptyValues(),
    mode: "onChange",
  });
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, dirtyFields, touchedFields, isSubmitted },
  } = methods;

  const isFieldValid = (name: keyof DepositFormValues) =>
    Boolean(
      (dirtyFields[name] || touchedFields[name] || isSubmitted) &&
      !errors[name],
    );

  const trxIdValue = useWatch({
    control,
    name: "trxId",
  });

  useEffect(() => {
    if (deposit) {
      reset({
        memberId: deposit.memberId,
        amount: Number(deposit.amount),
        paymentMethod: deposit.paymentMethod,
        depositDate: String(deposit.depositDate).slice(0, 10),
        trxId: deposit.trxId ?? "",
        note: deposit.note ?? "",
      });
    } else {
      reset(getEmptyValues());
    }
  }, [deposit, isOpen, reset]);

  const selectedPaymentMethod = useWatch({
    control,
    name: "paymentMethod",
  }) as DepositPaymentMethod | undefined;

  const showTrxId = isMobileBankingMethod(selectedPaymentMethod);

  if (!can(isEdit ? PERMISSIONS.DEPOSIT_UPDATE : PERMISSIONS.DEPOSIT_CREATE)) {
    return null;
  }

  const onSubmit = (data: DepositFormValues) => {
    const trxId = data.trxId?.trim() ? data.trxId.trim() : null;
    const depositDate = data.depositDate?.trim() || undefined;

    if (isEdit) {
      updateMutation.mutate(
        {
          id: deposit.id,
          payload: {
            amount: data.amount,
            paymentMethod: data.paymentMethod,
            depositDate,
            trxId: isMobileBankingMethod(data.paymentMethod)
              ? trxId
              : undefined,
            note: data.note?.trim() || null,
          },
        },
        {
          onSuccess: () => {
            reset(getEmptyValues());
            onClose();
          },
        },
      );
    } else {
      createMutation.mutate(
        {
          memberId: data.memberId,
          amount: data.amount,
          paymentMethod: data.paymentMethod,
          depositDate,
          trxId: isMobileBankingMethod(data.paymentMethod) ? trxId : null,
          note: data.note?.trim() || undefined,
        },
        {
          onSuccess: () => {
            reset(getEmptyValues());
            onClose();
          },
        },
      );
    }
  };

  return (
    <FormProvider {...methods}>
      <RecordFormModal
        isOpen={isOpen}
        onClose={onClose}
        title={isEdit ? "Update Deposit" : "Add Deposit"}
        isEdit={isEdit}
        isPending={isEdit ? updateMutation.isPending : createMutation.isPending}
        onSubmit={handleSubmit(onSubmit)}
        permission={
          isEdit ? PERMISSIONS.DEPOSIT_UPDATE : PERMISSIONS.DEPOSIT_CREATE
        }
      >
        {depositFields.map((field) => (
          <Fragment key={field.name}>
            {field.name === "note" && (
              <>
                <Controller
                  name="paymentMethod"
                  control={methods.control}
                  render={({ field: paymentMethodField }) => (
                    <Select
                      required
                      label="Payment Method"
                      placeholder="Select payment method"
                      value={paymentMethodField.value}
                      options={[...DEPOSIT_PAYMENT_METHOD_OPTIONS]}
                      error={errors.paymentMethod?.message}
                      onChange={(event) =>
                        paymentMethodField.onChange(
                          event.target.value as DepositPaymentMethod,
                        )
                      }
                    />
                  )}
                />

                {showTrxId && (
                  <Input
                    label="Transaction ID"
                    type="text"
                    placeholder="Enter transaction ID"
                    showRequiredIndicator
                    isValid={isFieldValid("trxId") && !!trxIdValue?.trim()}
                    error={errors.trxId?.message}
                    {...register("trxId")}
                  />
                )}

                <Input
                  label="Deposit Date"
                  type="date"
                  showRequiredIndicator
                  error={errors.depositDate?.message}
                  {...register("depositDate")}
                />
              </>
            )}

            <Input
              label={field.label}
              type={field.type}
              placeholder={field.placeholder}
              showRequiredIndicator={field.showRequiredIndicator}
              isValid={
                field.showRequiredIndicator
                  ? isFieldValid(field.name)
                  : undefined
              }
              leftIcon={field.leftIcon}
              error={errors[field.name]?.message}
              {...register(field.name, {
                valueAsNumber: field.valueAsNumber,
              })}
            />
          </Fragment>
        ))}

        {!isEdit && (
          <MemberSelector<DepositFormValues>
            name="memberId"
            label="Select Member"
          />
        )}

        {!isEdit && (
          <ActionLink to={`${ROUTES.DEPOSIT}/quick-add`}>Quick Add</ActionLink>
        )}
      </RecordFormModal>
    </FormProvider>
  );
};
