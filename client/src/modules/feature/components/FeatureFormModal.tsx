import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { Checkbox } from "@/shared/components/ui/Checkbox";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";

import { featureFields } from "../configs/featureFields";
import { useCreateFeature } from "../hooks/useCreateFeature";
import { useUpdateFeature } from "../hooks/useUpdateFeature";
import {
  featureSchema,
  type FeatureFormValues,
} from "../schemas/feature.schema";
import type { IFeature } from "../types/feature.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  feature?: IFeature;
}

export const FeatureFormModal = ({ isOpen, onClose, feature }: Props) => {
  const { can } = useRBAC();

  const createMutation = useCreateFeature();
  const updateMutation = useUpdateFeature();

  const isEdit = !!feature;

  const {
    register,
    handleSubmit,
    reset,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<FeatureFormValues>({
    resolver: zodResolver(featureSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (feature) {
      reset({
        name: feature.name,
        slug: feature.slug,
        description: feature.description ?? "",
        isActive: feature.isActive,
      });
    } else {
      reset({
        name: "",
        slug: "",
        description: "",
        isActive: true,
      });
    }
  }, [feature, reset]);

  if (!can(isEdit ? PERMISSIONS.FEATURE_UPDATE : PERMISSIONS.FEATURE_CREATE)) {
    return null;
  }

  const onSubmit = (data: FeatureFormValues) => {
    if (isEdit) {
      updateMutation.mutate(
        {
          id: feature.id,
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

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Update Feature" : "Add Feature"}
      isEdit={isEdit}
      isPending={isEdit ? updateMutation.isPending : createMutation.isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={
        isEdit ? PERMISSIONS.FEATURE_UPDATE : PERMISSIONS.FEATURE_CREATE
      }
      submitLabel={isEdit ? "Update Feature" : "Save Feature"}
      formClassName="space-y-5"
    >
      {featureFields.map((field) => (
        <FormInput<FeatureFormValues>
          name={field.name}
          control={control}
          getFieldState={getFieldState}
          key={field.name}
          label={field.label}
          type={field.type}
          placeholder={field.placeholder}
          leftIcon={field.leftIcon}
          error={errors[field.name]?.message}
          registration={register(field.name)}
        />
      ))}

      <label className="flex cursor-pointer items-center gap-3">
        <Controller
          name="isActive"
          control={control}
          render={({ field }) => (
            <Checkbox checked={field.value} onChange={field.onChange} />
          )}
        />
        <span className="text-sm font-medium text-theme-text">Active</span>
      </label>
    </RecordFormModal>
  );
};
