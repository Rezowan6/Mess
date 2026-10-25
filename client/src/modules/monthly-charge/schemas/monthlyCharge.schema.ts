import { z } from "zod";

export const monthlyChargeSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name cannot exceed 100 characters"),
  amount: z.number({ message: "Amount is required" }).min(0, "Amount cannot be negative").max(99_999_999.99, "Amount is too large").refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
    "Amount can have at most 2 decimal places",
  ),
  description: z.string().trim().max(500, "Description cannot exceed 500 characters").optional(),
});

export type MonthlyChargeFormValues = z.infer<typeof monthlyChargeSchema>;
