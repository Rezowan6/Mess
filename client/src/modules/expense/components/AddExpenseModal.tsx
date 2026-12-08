import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { useCreateExpense } from "../hooks/useCreateExpense";
import { useUpdateExpense } from "../hooks/useUpdateExpense";

import { useRBAC } from "@/shared/hooks/useRBAC";

import { FormInput } from "@/shared/forms/FormInput";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useExpenseFields } from "../configs/expense.fields.config";
import {
  expenseSchema,
  type ExpenseFormValues,
} from "../schemas/expense.schema";
import type { IExpense } from "../types/expense.types";

interface Props {
  isOpen: boolean;

  onClose: () => void;

  expense?: IExpense;
}

export const AddExpenseModal = ({ isOpen, onClose, expense }: Props) => {
  const { can } = useRBAC();

  const createMutation = useCreateExpense();

  const updateMutation = useUpdateExpense();

  const isEdit = !!expense;

  const {
    register,
    handleSubmit,
    reset,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),

    defaultValues: {
      amount: undefined,
      signature: "",
      category: "",
      description: "",
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (expense) {
      reset({
        amount: expense.amount,
        signature: expense.signature,
        category: expense.category ?? "",
        description: expense.description ?? "",
      });
    } else {
      reset({
        amount: undefined,
        signature: "",
        category: "",
        description: "",
      });
    }
  }, [expense, reset]);

  if (!can(isEdit ? PERMISSIONS.EXPENSE_UPDATE : PERMISSIONS.EXPENSE_CREATE)) {
    return null;
  }

  const onSubmit = (data: ExpenseFormValues) => {
    if (isEdit) {
      updateMutation.mutate(
        {
          id: expense.id,
          payload: data,
        },
        {
          onSuccess: () => {
            reset();
            onClose();
          },
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    }
  };

  const expenseFields = useExpenseFields();

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Update Expense" : "Add Expense"}
      isEdit={isEdit}
      isPending={isEdit ? updateMutation.isPending : createMutation.isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={
        isEdit ? PERMISSIONS.EXPENSE_UPDATE : PERMISSIONS.EXPENSE_CREATE
      }
    >
      {expenseFields.map((field) => (
        <FormInput<ExpenseFormValues>
          key={field.name}
          name={field.name}
          control={control}
          getFieldState={getFieldState}
          label={field.label}
          type={field.type}
          placeholder={field.placeholder}
          placeholderTexts={field.placeholderTexts}
          leftIcon={field.leftIcon}
          showRequiredIndicator={field.showRequiredIndicator}
          error={errors[field.name]?.message}
          registration={register(field.name, {
            valueAsNumber: field.valueAsNumber,
          })}
        />
      ))}
    </RecordFormModal>
  );
};
