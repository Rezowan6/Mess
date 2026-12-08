import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { Checkbox } from "@/shared/components/ui/Checkbox";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";

import { PLAN_FORM_CONFIG } from "../configs/planForm.config";
import { useCreatePlan } from "../hooks/useCreatePlan";
import { useUpdatePlan } from "../hooks/useUpdatePlan";
import { planSchema, type PlanFormData } from "../schemas/plan.schema";
import type { IPlan } from "../types/plan.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  plan?: IPlan | null;
}

const getPlanFormValues = (plan?: IPlan | null): PlanFormData => ({
  name: plan?.name ?? "",
  slug: plan?.slug ?? "",
  description: plan?.description ?? "",
  monthlyPrice: plan?.monthlyPrice ?? "",
  yearlyPrice: plan?.yearlyPrice ?? "",
  currency: plan?.currency ?? "BDT",
  durationDays: plan?.durationDays ?? 30,
  maxMembers: plan?.maxMembers ?? 10,
  isActive: plan?.isActive ?? true,
});

export const PlanForm = ({ isOpen, onClose, plan }: Props) => {
  const { can } = useRBAC();
  const isEdit = !!plan;

  const createMutation = useCreatePlan();
  const updateMutation = useUpdatePlan();

  const {
    register,
    control,
    handleSubmit,
    reset,
    getFieldState,
    formState: { errors },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: getPlanFormValues(plan),
  });

  useEffect(() => {
    reset(getPlanFormValues(plan));
  }, [plan, reset]);

  const onSubmit = async (values: PlanFormData) => {
    if (isEdit) {
      await updateMutation.mutateAsync({
        id: plan.id,
        payload: values,
      });
    } else {
      await createMutation.mutateAsync(values);
    }

    onClose();
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  if (!can(isEdit ? PERMISSIONS.PLAN_UPDATE : PERMISSIONS.PLAN_CREATE)) {
    return null;
  }

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Update Plan" : "Create Plan"}
      isEdit={isEdit}
      isPending={isLoading}
      onSubmit={handleSubmit(onSubmit)}
      permission={isEdit ? PERMISSIONS.PLAN_UPDATE : PERMISSIONS.PLAN_CREATE}
      submitLabel={isEdit ? "Update Plan" : "Create Plan"}
      submitLoadingText={isEdit ? "Updating..." : "Creating..."}
      formClassName="space-y-5"
    >
      {Object.entries(PLAN_FORM_CONFIG.fields).map(([key, field]) => {
        if (field.type === "checkbox") {
          return (
            <label key={key} className="flex cursor-pointer items-center gap-3">
              <Controller
                name="isActive"
                control={control}
                render={({ field: checkboxField }) => (
                  <Checkbox
                    checked={checkboxField.value}
                    onChange={checkboxField.onChange}
                  />
                )}
              />
              <span className="text-sm font-medium text-theme-text">
                {field.label}
              </span>
            </label>
          );
        }

        return (
          <FormInput<PlanFormData>
            name={key as keyof PlanFormData}
            control={control}
            getFieldState={getFieldState}
            key={key}
            type={field.type}
            label={field.label}
            placeholder={field.placeholder}
            registration={register(key as keyof PlanFormData, {
              valueAsNumber: key === "durationDays" || key === "maxMembers",
            })}
            error={errors[key as keyof PlanFormData]?.message}
          />
        );
      })}
    </RecordFormModal>
  );
};
