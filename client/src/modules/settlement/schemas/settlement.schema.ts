import { z } from "zod";
import {
  PAYMENT_METHODS as SETTLEMENT_PAYMENT_METHODS,
  PAYMENT_METHOD_OPTIONS as SETTLEMENT_PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from "@/shared/constants/paymentMethod";

export { SETTLEMENT_PAYMENT_METHODS, SETTLEMENT_PAYMENT_METHOD_OPTIONS };
export type SettlementPaymentMethod = PaymentMethod;

// DECIMAL(10,2) in the database
const MAX_AMOUNT = 99_999_999.99;

const hasMaxTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const idField = z
  .number({ message: "Enter a valid ID" })
  .int("Enter a valid ID")
  .positive("Enter a valid ID")
  .optional();

const baseSchema = z.object({
  memberId: idField,
  payerId: idField,
  payeeId: idField,
  amount: z
    .number({ message: "Amount is required" })
    .positive("Amount must be greater than zero")
    .max(MAX_AMOUNT, "Amount is too large")
    .refine(hasMaxTwoDecimals, "Maximum 2 decimal places"),
  paymentMethod: z.enum(SETTLEMENT_PAYMENT_METHODS, {
    message: "Payment method is required",
  }),
  transactionReference: z
    .string()
    .trim()
    .max(150, "Reference must be at most 150 characters")
    .optional(),
  note: z
    .string()
    .trim()
    .max(2_000, "Note must be at most 2000 characters")
    .optional(),
});

export type SettlementFormValues = z.infer<typeof baseSchema>;

const createSchema = baseSchema.superRefine((values, ctx) => {
  const { memberId, payerId, payeeId } = values;

  for (const key of ["memberId", "payerId", "payeeId"] as const) {
    if (values[key] === undefined) {
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: "This field is required",
      });
    }
  }

  if (payerId !== undefined && payerId === payeeId) {
    ctx.addIssue({
      code: "custom",
      path: ["payeeId"],
      message: "Payer and payee must be different",
    });
  }

  if (
    memberId !== undefined &&
    payerId !== undefined &&
    payeeId !== undefined &&
    memberId !== payerId &&
    memberId !== payeeId
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["memberId"],
      message: "Member must be either the payer or the payee",
    });
  }
});

// Edit mode: payer, payee and member can never change
export const getSettlementSchema = (isEdit: boolean) =>
  isEdit ? baseSchema : createSchema;
