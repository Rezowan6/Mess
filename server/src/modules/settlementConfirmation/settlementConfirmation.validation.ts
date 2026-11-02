import { z } from "zod";

const MAX_BIGINT_ID = 9_223_372_036_854_775_807n;

const bigintId = z
  .string()
  .regex(/^[1-9]\d{0,18}$/, "ID must be a positive integer")
  .refine(
    (value) =>
      /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= MAX_BIGINT_ID,
    "ID is too large",
  );

const optionalNote = z
  .string()
  .trim()
  .min(1, "Note cannot be empty")
  .max(1000, "Note must be at most 1000 characters")
  .optional();

const requiredReason = z
  .string()
  .trim()
  .min(3, "A meaningful reason is required")
  .max(2000, "Reason must be at most 2000 characters");

export const settlementIdParamSchema = z.strictObject({
  settlementId: bigintId,
});

export const confirmationIdParamSchema = z.strictObject({
  id: bigintId,
});

export const markSettlementPaidSchema = z.strictObject({
  transactionReference: z
    .string()
    .trim()
    .min(1, "Transaction reference cannot be empty")
    .max(150, "Transaction reference must be at most 150 characters")
    .optional(),
  note: optionalNote,
});

export const confirmSettlementReceivedSchema = z.strictObject({
  note: optionalNote,
});

export const rejectSettlementConfirmationSchema = z.strictObject({
  reason: requiredReason,
});

export const disputeSettlementSchema = z.strictObject({
  reason: requiredReason,
});

export const settlementConfirmationListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
});
