import { getLocalDate } from "@/shared/utils/date.utils";
import { z } from "zod";

const mealQuantitySchema = z.coerce
  .number()
  .finite("Meal quantity must be a valid number")
  .min(0, "Meal quantity cannot be negative")
  .refine(
    (value) => Number.isInteger(value * 2),
    "Meal quantity must be in increments of 0.5",
  );

const hasAtLeastOneMeal = (data: {
  breakfast: number;
  lunch: number;
  dinner: number;
}) => data.breakfast > 0 || data.lunch > 0 || data.dinner > 0;

const isFutureDate = (date: string): boolean => {
  const today = getLocalDate();

  return date > today;
};

export const mealRequestSchema = z
  .object({
    fromDate: z.string().min(1, "From date is required"),

    toDate: z.string().min(1, "To date is required"),

    breakfast: mealQuantitySchema,

    lunch: mealQuantitySchema,

    dinner: mealQuantitySchema,
  })
  .refine((data) => isFutureDate(data.fromDate), {
    message: "You cannot select today or any date before today.",
    path: ["fromDate"],
  })
  .refine((data) => data.fromDate <= data.toDate, {
    message: "From date cannot be greater than to date.",
    path: ["toDate"],
  })
  .refine(hasAtLeastOneMeal, {
    message: "Please select at least one meal.",
    path: ["breakfast"],
  });

export type MealRequestFormValues = z.infer<typeof mealRequestSchema>;

export const mealRequestSchemaByDate = z
  .object({
    date: z.string().min(1, "Date is required"),

    breakfast: mealQuantitySchema,

    lunch: mealQuantitySchema,

    dinner: mealQuantitySchema,
  })
  .refine((data) => isFutureDate(data.date), {
    message: "You cannot select today or any date before today.",
    path: ["date"],
  })
  .refine(hasAtLeastOneMeal, {
    message: "Please select at least one meal.",
    path: ["breakfast"],
  });

export type MealRequestFormValuesByDate = z.infer<
  typeof mealRequestSchemaByDate
>;
