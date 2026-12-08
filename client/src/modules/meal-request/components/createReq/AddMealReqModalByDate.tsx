import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type z from "zod";

import { MealCounterField } from "@/modules/meal-request/components/createReq/MealCounterField";
import { mealFields } from "@/modules/meal-request/configs/mealFields";
import { useCreateMealRequestByDate } from "@/modules/meal-request/hooks/useCreateMealRequestByDate";
import { mealRequestSchemaByDate } from "@/modules/meal-request/schemas/mealRequest.schema";
import type { ICreateMealRequestByDatePayload } from "@/modules/meal-request/types/mealRequest.types";
import { useMealSetting } from "@/modules/meal-setting/hooks/useMealSetting";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { FormInput } from "@/shared/forms/FormInput";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { Checkbox } from "@/shared/components/ui/Checkbox";

type MealRequestFormInput = z.input<typeof mealRequestSchemaByDate>;
type MealRequestFormOutput = z.output<typeof mealRequestSchemaByDate>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const AddMealReqModalByDate = ({ isOpen, onClose }: Props) => {
  const [halfStep, setHalfStep] = useState(false);
  const { can } = useRBAC();
  const { data: mealSettingData } = useMealSetting();
  const mealSetting = mealSettingData?.data;

  const createMutation = useCreateMealRequestByDate();

  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<MealRequestFormInput, unknown, MealRequestFormOutput>({
    resolver: zodResolver(mealRequestSchemaByDate),
    defaultValues: {
      date: "",
      breakfast: 0,
      lunch: 0,
      dinner: 0,
    },
  });

  useEffect(() => {
    if (!isOpen) {
      reset({
        date: "",
        breakfast: 0,
        lunch: 0,
        dinner: 0,
      });
    }
  }, [isOpen, reset]);

  if (!can(PERMISSIONS.MEAL_REQUEST_CREATE)) {
    return null;
  }

  const onSubmit = (values: ICreateMealRequestByDatePayload) => {
    createMutation.mutate(values, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const handleHalfStepChange = (checked: boolean) => {
    setHalfStep(checked);

    if (!checked) {
      for (const meal of mealFields) {
        const currentValue = Number(getValues(meal.name) ?? 0);

        if (currentValue > 0 && currentValue < 1) {
          setValue(meal.name, 1, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }
      }
    }
  };

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Meal Request"
      isEdit={false}
      isPending={createMutation.isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={PERMISSIONS.MEAL_REQUEST_CREATE}
    >
      <div>
        <label className="mb-1 block text-sm font-medium">
          Date{" "}
          <span className="text-theme-text-muted">(Month / Day / Year)</span>
        </label>

        <FormInput<MealRequestFormInput>
          name="date"
          control={control}
          getFieldState={getFieldState}
          type="date"
          placeholder="mm / dd / yyyy"
          showRequiredIndicator
          className="w-full text-theme-text-muted"
          error={errors.date?.message}
          registration={register("date")}
        />
      </div>

      <div className="mb-3 flex items-center justify-end gap-2">
        <Checkbox
          checked={halfStep}
          onChange={handleHalfStepChange}
          aria-label="Enable half meal quantity"
        />

        <span className="text-sm text-theme-text-muted">Use 0.5 quantity</span>
      </div>

      {mealFields.map((meal) => (
        <MealCounterField
          key={meal.name}
          name={meal.name}
          label={meal.label}
          control={control}
          max={mealSetting?.maxMealPerRequest}
          halfStep={halfStep}
          error={errors[meal.name]?.message}
        />
      ))}
    </RecordFormModal>
  );
};
