import { z } from "zod";

import { DepositPaymentMethod } from "./deposit.interface.js";

// DECIMAL(10,2) in the database, this smaller limit catches typing mistakes
const MAX_AMOUNT = 99_999_999.99;

const hasMaxTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const positiveInt = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .positive(`${label} must be greater than zero`);

const amountSchema = z
  .number({ error: "Amount must be a number" })
  .positive("Amount must be greater than zero")
  .max(MAX_AMOUNT, "Amount is too large")
  .refine(hasMaxTwoDecimals, "Amount can have at most 2 decimal places");

const paymentMethodSchema = z.enum(DepositPaymentMethod, {
  error: "Invalid payment method",
});

const trxIdSchema = z
  .string()
  .trim()
  .min(1, "Transaction ID is required")
  .max(100, "Transaction ID is too long")
  .nullable()
  .optional();

const depositDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Deposit date must be in YYYY-MM-DD format")
  .refine(
    (value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    },
    { error: "Invalid deposit date" },
  );

// strictObject: unknown keys (id, tenantId, createdBy, mealSessionId...) are rejected
export const createDepositSchema = z
  .strictObject({
    memberId: positiveInt("memberId"),
    amount: amountSchema,
    paymentMethod: paymentMethodSchema,
    depositDate: depositDateSchema.optional(),
    trxId: trxIdSchema,
    note: z.string().trim().max(500, "Note is too long").optional(),
  })
  .superRefine((values, ctx) => {
    const isMobileBanking =
      values.paymentMethod === DepositPaymentMethod.BKASH ||
      values.paymentMethod === DepositPaymentMethod.NAGAD ||
      values.paymentMethod === DepositPaymentMethod.ROCKET;

    if (isMobileBanking && !values.trxId?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["trxId"],
        message: "Transaction ID is required for this payment method",
      });
    }
  });

export const updateDepositSchema = z
  .strictObject({
    amount: amountSchema.optional(),
    paymentMethod: paymentMethodSchema.optional(),
    depositDate: depositDateSchema.optional(),
    trxId: trxIdSchema.nullable().optional(),
    note: z.string().trim().max(500, "Note is too long").nullable().optional(),
  })
  .refine(
    (values) =>
      values.amount !== undefined ||
      values.paymentMethod !== undefined ||
      values.depositDate !== undefined ||
      values.trxId !== undefined ||
      values.note !== undefined,
    { error: "At least one field is required" },
  )
  .superRefine((values, ctx) => {
    if (
      values.paymentMethod &&
      values.paymentMethod !== DepositPaymentMethod.CASH &&
      !values.trxId
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["trxId"],
        message: "Transaction ID is required for this payment method",
      });
    }
  });

export type CreateDepositBody = z.infer<typeof createDepositSchema>;
export type UpdateDepositBody = z.infer<typeof updateDepositSchema>;
