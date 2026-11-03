import { z } from "zod";

export const settlementConfirmationActionSchema = z.object({
  settlementId: z
    .string()
    .trim()
    .min(1, "Settlement ID is required")
    .regex(/^[1-9]\d{0,18}$/, "Settlement ID must be a positive integer")
    .refine(
      (value) => BigInt(value) <= 9_223_372_036_854_775_807n,
      "Settlement ID is too large",
    ),
  transactionReference: z
    .string()
    .trim()
    .max(150, "Transaction reference is too long")
    .optional()
    .or(z.literal("")),
  note: z
    .string()
    .trim()
    .max(1000, "Note is too long")
    .optional()
    .or(z.literal("")),
  reason: z
    .string()
    .trim()
    .min(3, "Reason must be at least 3 characters")
    .max(2000, "Reason is too long")
    .optional()
    .or(z.literal("")),
});

export type SettlementConfirmationActionFormValues = z.infer<
  typeof settlementConfirmationActionSchema
>;
