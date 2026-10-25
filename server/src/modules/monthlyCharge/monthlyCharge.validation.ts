import { z } from "zod";

const MAX_AMOUNT = 99_999_999.99;

const amountSchema = z
  .number({ error: "Amount must be a number" })
  .min(0, "Amount cannot be negative")
  .max(MAX_AMOUNT, "Amount is too large")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
    "Amount can have at most 2 decimal places",
  );

const codeSchema = z
  .string()
  .trim()
  .min(2, "Code must be at least 2 characters")
  .max(60, "Code cannot exceed 60 characters")
  .regex(
    /^[a-z][a-z0-9_]*$/,
    "Code must start with a lowercase letter and contain only lowercase letters, numbers, and underscores",
  );

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(100, "Name cannot exceed 100 characters");

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "Description cannot exceed 500 characters")
  .optional();

export const createMonthlyChargeSchema = z.strictObject({
  code: codeSchema,
  name: nameSchema,
  amount: amountSchema,
  description: descriptionSchema,
});

export const updateMonthlyChargeSchema = z
  .strictObject({
    name: nameSchema.optional(),
    amount: amountSchema.optional(),
    description: descriptionSchema,
    isActive: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.amount !== undefined ||
      value.description !== undefined ||
      value.isActive !== undefined,
    { error: "At least one field is required" },
  );

export const monthlyChargeIdParamSchema = z.object({
  id: z.coerce
    .number({ error: "Id must be a number" })
    .int("Id must be a whole number")
    .positive("Id must be greater than zero"),
});

export type CreateMonthlyChargeBody = z.infer<
  typeof createMonthlyChargeSchema
>;
export type UpdateMonthlyChargeBody = z.infer<
  typeof updateMonthlyChargeSchema
>;
