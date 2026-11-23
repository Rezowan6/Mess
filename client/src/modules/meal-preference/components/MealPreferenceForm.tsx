import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/shared/components/ui/Button";

import { useMealPreference } from "../hooks/useMealPreference";
import { useUpsertMealPreference } from "../hooks/useUpsertMealPreference";

import { MealCounterField } from "@/modules/meal-request/components/createReq/MealCounterField";
import { mealFields } from "@/modules/meal-request/configs/mealFields";
import { useMealSetting } from "@/modules/meal-setting/hooks/useMealSetting";
import { neuCardStaticClass } from "@/shared/components/ui/SummaryStat";
import { cn } from "@/shared/utils/cn";
import type { IUpsertMealPreferenceDto } from "../types/mealPreference.types";
import { MealPreferenceSkeleton } from "./MealPreferenceSkeleton";
import { Checkbox } from "@/shared/components/ui/Checkbox";

export const MealPreferenceForm = () => {
  const [halfStep, setHalfStep] = useState(false);
  const {
    reset,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isDirty, errors },
  } = useForm<IUpsertMealPreferenceDto>({
    defaultValues: {
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      guestMeal: 0,
    },
  });

  const { data: preferenceData, isLoading } = useMealPreference();
  const hasPreference = Boolean(preferenceData?.data);

  const { data: mealSettingData } = useMealSetting();
  const mealSetting = mealSettingData?.data;

  useEffect(() => {
    if (!preferenceData?.data) return;

    reset({
      breakfast: preferenceData.data.breakfast,
      lunch: preferenceData.data.lunch,
      dinner: preferenceData.data.dinner,
      guestMeal: preferenceData.data.guestMeal,
    });
  }, [preferenceData, reset]);

  const { mutate, isPending } = useUpsertMealPreference();

  const onSubmit = (values: IUpsertMealPreferenceDto) => {
    mutate(values, {
      onError: () => {
        if (!preferenceData?.data) return;
        reset({
          breakfast: Number(preferenceData.data.breakfast),
          lunch: Number(preferenceData.data.lunch),
          dinner: Number(preferenceData.data.dinner),
          guestMeal: Number(preferenceData.data.guestMeal),
        });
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

  if (isLoading) {
    return <MealPreferenceSkeleton />;
  }

  return (
    <div>
      {!hasPreference && (
        <div>
          <p className="text-text-muted">
            You haven't set your meal preference yet.
          </p>
          <p className="text-xs text-theme-success">
            Save your preference to enable automatic meal requests.
          </p>
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className={cn(neuCardStaticClass, "p-2 mb-4")}>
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
        </div>
        <div className="flex justify-between items-center">
          <div className="mb-3 flex items-center justify-start gap-2">
            <Checkbox
              checked={halfStep}
              onChange={handleHalfStepChange}
              aria-label="Enable half meal quantity"
            />

            <span className="text-sm text-theme-text-muted">
              Use 0.5 quantity
            </span>
          </div>
          <Button
            type="submit"
            variant="success"
            disabled={!isDirty || isPending}
            loading={isPending}
            loadingText="Saving..."
          >
            Save
          </Button>
        </div>
      </form>
    </div>
  );
};
