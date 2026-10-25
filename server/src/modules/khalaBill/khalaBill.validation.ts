import { z } from "zod";
import { DepositPaymentMethod } from "../deposit/deposit.interface.js";
import { KHALA_BILL_STATUS } from "./khalaBill.interface.js";

const MAX_AMOUNT = 99_999_999.99;

const hasMaxTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const amountSchema = z
  .number({ error: "Amount must be a number" })
  .positive("Amount must be greater than zero")
  .max(MAX_AMOUNT, "Amount is too large")
  .refine(hasMaxTwoDecimals, "Amount can have at most 2 decimal places");

const positiveInt = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .positive(`${label} must be greater than zero`);

export const createKhalaBillSchema = z.strictObject({
  userId: positiveInt("userId"),
  amount: amountSchema,
  paymentMethod: z.enum(DepositPaymentMethod, {
    error: "Invalid payment method",
  }),
  status: z.enum(KHALA_BILL_STATUS, { error: "Invalid Khala bill status" }),
  month: z
    .number()
    .int()
    .min(1, "Month must be between 1 and 12")
    .max(12, "Month must be between 1 and 12"),
  year: z
    .number()
    .int()
    .min(2000, "Year is not valid")
    .max(2100, "Year is not valid"),
});

export const updateKhalaBillSchema = z
  .strictObject({
    amount: amountSchema.optional(),
    status: z.enum(KHALA_BILL_STATUS).optional(),
  })
  .refine((value) => value.amount !== undefined || value.status !== undefined, {
    error: "At least one field is required",
  });

export const khalaBillIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int("Id must be a whole number")
    .positive("Id must be greater than zero"),
});

export type CreateKhalaBillBody = z.infer<typeof createKhalaBillSchema>;
export type UpdateKhalaBillBody = z.infer<typeof updateKhalaBillSchema>;
