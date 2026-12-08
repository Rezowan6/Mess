import { z } from "zod";

import { isValidDateString } from "@/shared/utils/date.utils";
import type { DepositPaymentMethod } from "../types/deposit.types";

export const DEPOSIT_PAYMENT_METHODS = [
  "cash",
  "bkash",
  "nagad",
  "rocket",
] as const satisfies readonly DepositPaymentMethod[];

export const DEPOSIT_PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: "cash" },
  { label: "bKash", value: "bkash" },
  { label: "Nagad", value: "nagad" },
  { label: "Rocket", value: "rocket" },
] as const;

const MOBILE_BANKING_METHODS: readonly DepositPaymentMethod[] = [
  "bkash",
  "nagad",
  "rocket",
];

const hasMaxTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const depositDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Deposit date must be in YYYY-MM-DD format")
  .refine(isValidDateString, "Invalid deposit date");

export const depositSchema = z
  .object({
    memberId: z
      .number({ error: "Member is required" })
      .min(1, "Member is required"),

    amount: z
      .number({ error: "Amount must be a number" })
      .positive("Amount must be greater than zero")
      .max(99_999_999.99, "Amount is too large")
      .refine(hasMaxTwoDecimals, "Amount can have at most 2 decimal places"),

    paymentMethod: z.enum(DEPOSIT_PAYMENT_METHODS, {
      error: "Payment method is required",
    }),

    depositDate: depositDateSchema.optional(),

    trxId: z
      .string()
      .trim()
      .max(100, "Transaction ID is too long")
      .optional(),

    note: z.string().trim().max(500, "Note is too long").optional(),
  })
  .superRefine((values, ctx) => {
    if (
      MOBILE_BANKING_METHODS.includes(values.paymentMethod) &&
      !values.trxId?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["trxId"],
        message: "Transaction ID is required for this payment method",
      });
    }
  });

export type DepositFormValues = z.infer<typeof depositSchema>;

export const isMobileBankingMethod = (
  method?: DepositPaymentMethod | string,
): boolean =>
  method === "bkash" || method === "nagad" || method === "rocket";
