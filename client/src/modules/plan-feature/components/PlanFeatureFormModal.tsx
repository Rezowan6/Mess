import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Modal } from "@/shared/components/ui/Modal";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

import { useCreatePlanFeature } from "../hooks/useCreatePlanFeature";
import { useUpdatePlanFeature } from "../hooks/useUpdatePlanFeature";
import {
  planFeatureSchema,
  type PlanFeatureFormValues,
} from "../schemas/planFeature.schema";
import type { IPlanFeature } from "../types/planFeature.types";
import { Controller } from "react-hook-form";

import { Select } from "@/shared/components/ui/Select";
import { showApiErrorToast } from "@/shared/utils/toast";

import { useActiveFeatures } from "@/modules/feature/hooks/useActiveFeatures";
import { usePlans } from "@/modules/plan/hooks/usePlans";
import { usePlanFeatures } from "../hooks/usePlanFeatures";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  planFeature?: IPlanFeature;
  planId?: number;
  featureId?: number;
}

export const PlanFeatureFormModal = ({
  isOpen,
  onClose,
  planFeature,
  planId,
  featureId,
}: Props) => {
  const { can } = useRBAC();

  const createMutation = useCreatePlanFeature();
  const updateMutation = useUpdatePlanFeature();

  const { data: plansData, isPending: plansPending } = usePlans();
  const { data: featuresData, isPending: featuresPending } =
    useActiveFeatures();

  const { data: planFeaturesData } = usePlanFeatures();
  const existingPlanFeatures = planFeaturesData?.data ?? [];

  const plans = plansData?.data ?? [];
  const features = featuresData?.data ?? [];

  const planOptions = plans
    .filter((plan) => plan.isActive)
    .map((plan) => ({
      label: `${plan.name} — ${plan.currency} ${plan.monthlyPrice}`,
      value: plan.id,
    }));

  const featureOptions = features.map((feature) => ({
    label: `${feature.name} (${feature.slug})`,
    value: feature.id,
  }));

  const isEdit = !!planFeature;

  const {
    control,
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlanFeatureFormValues>({
    resolver: zodResolver(planFeatureSchema),
    defaultValues: {
      planId: planId ?? undefined,
      featureId: featureId ?? undefined,
      value: "",
    },
  });

  const selectedPlanId = watch("planId");
  const selectedFeatureId = watch("featureId");

  const duplicateAssignment =
    !isEdit &&
    Boolean(
      selectedPlanId &&
      selectedFeatureId &&
      existingPlanFeatures.some(
        (item) =>
          item.planId === selectedPlanId &&
          item.featureId === selectedFeatureId,
      ),
    );
  useEffect(() => {
    if (planFeature) {
      reset({
        planId: planFeature.planId,
        featureId: planFeature.featureId,
        value: planFeature.value ?? "",
      });
    } else {
      reset({
        planId: planId ?? undefined,
        featureId: featureId ?? undefined,
        value: "",
      });
    }
  }, [planFeature, planId, featureId, reset]);

  if (
    !can(
      isEdit
        ? PERMISSIONS.PLAN_FEATURE_UPDATE
        : PERMISSIONS.PLAN_FEATURE_CREATE,
    )
  ) {
    return null;
  }

  const onSubmit = (data: PlanFeatureFormValues) => {
    if (isEdit) {
      updateMutation.mutate(
        {
          id: planFeature.id,
          payload: data,
        },
        {
          onSuccess: () => {
            reset();
            onClose();
          },
          onError: (error) => {
            showApiErrorToast(error);
          },
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          reset();
          onClose();
        },
        onError: (error) => {
          showApiErrorToast(error);
        },
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Update Plan Feature" : "Add Plan Feature"}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Controller
          name="planId"
          control={control}
          render={({ field }) => (
            <Select
              label="Subscription Plan"
              placeholder="Select a plan"
              options={planOptions}
              value={field.value ?? ""}
              onChange={(event) => field.onChange(Number(event.target.value))}
              isLoading={plansPending}
              error={errors.planId?.message}
              disabled={isEdit}
            />
          )}
        />

        <Controller
          name="featureId"
          control={control}
          render={({ field }) => (
            <Select
              label="Feature"
              placeholder="Select an active feature"
              options={featureOptions}
              value={field.value ?? ""}
              onChange={(event) => field.onChange(Number(event.target.value))}
              isLoading={featuresPending}
              error={errors.featureId?.message}
              disabled={isEdit}
            />
          )}
        />

        <Input
          label="Feature Value"
          placeholder="Example: true, unlimited, 10, enabled"
          helperText='Use "true" for boolean entitlement features.'
          error={errors.value?.message}
          {...register("value")}
        />

        {duplicateAssignment && (
          <p
            role="alert"
            className="rounded-theme-md border border-theme-warning/30 bg-theme-warning/10 px-3 py-2 text-sm text-theme-warning"
          >
            This feature is already assigned to the selected plan.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="error" onClick={onClose}>
            Cancel
          </Button>

          <Button
            variant="success"
            type="submit"
            disabled={duplicateAssignment}
            loading={
              isEdit ? updateMutation.isPending : createMutation.isPending
            }
            loadingText={isEdit ? "Updating..." : "Saving..."}
            permission={
              isEdit
                ? PERMISSIONS.PLAN_FEATURE_UPDATE
                : PERMISSIONS.PLAN_FEATURE_CREATE
            }
          >
            {isEdit ? "Update Plan Feature" : "Save Plan Feature"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
