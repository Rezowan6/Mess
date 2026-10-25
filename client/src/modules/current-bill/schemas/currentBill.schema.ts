import { z } from "zod";

import {
  BILL_PAYMENT_METHODS as CURRENT_BILL_PAYMENT_METHODS,
  normalizeBillPaymentMethod,
} from "@/shared/constants/paymentMethod";
import { hasMaxTwoDecimals, MAX_MONEY_AMOUNT } from "@/shared/utils/form.utils";

export {
  BILL_PAYMENT_METHOD_OPTIONS as CURRENT_BILL_PAYMENT_METHOD_OPTIONS,
} from "@/shared/constants/paymentMethod";
export const normalizePaymentMethod = normalizeBillPaymentMethod;
export type CurrentBillPaymentMethod = (typeof CURRENT_BILL_PAYMENT_METHODS)[number];

export const CURRENT_BILL_STATUS = [
  "pending",
  "partially_paid",
  "paid",
] as const;

export const CURRENT_BILL_STATUS_OPTIONS = [
  { label: "Pending", value: "pending" },
  { label: "Partially Paid", value: "partially_paid" },
  { label: "Paid", value: "paid" },
] as const;

const baseSchema = z.object({
  userId: z
    .number({ message: "Select a member" })
    .int("Select a member")
    .positive("Select a member")
    .optional(),
  amount: z
    .number({ message: "Amount is required" })
    .positive("Amount must be greater than zero")
    .max(MAX_MONEY_AMOUNT, "Amount is too large")
    .refine(hasMaxTwoDecimals, "Maximum 2 decimal places"),
  paymentMethod: z.enum(CURRENT_BILL_PAYMENT_METHODS, {
    message: "Payment method is required",
  }),
  status: z.enum(CURRENT_BILL_STATUS, { message: "Payment status is required" }),
  month: z
    .number({ message: "Month is required" })
    .int()
    .min(1, "Select a valid month")
    .max(12, "Select a valid month"),
  year: z
    .number({ message: "Year is required" })
    .int()
    .min(2000, "Select a valid year")
    .max(2100, "Select a valid year"),
});

export type CurrentBillFormValues = z.infer<typeof baseSchema>;

const createSchema = baseSchema.refine(
  (values) => values.userId !== undefined,
  {
    path: ["userId"],
    message: "Select a member",
  },
);

// Edit mode: the member of a bill can never change
export const getCurrentBillSchema = (isEdit: boolean) =>
  isEdit ? baseSchema : createSchema;
