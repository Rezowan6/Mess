import { z } from "zod";
import {
  SETTLEMENT_PAYMENT_METHOD,
  SETTLEMENT_RESOLUTION_OUTCOME,
  SETTLEMENT_STATUS,
  type SettlementResolutionOutcome,
} from "./settlement.interface.js";
import { isResolutionReferenceRequired } from "./settlement.policy.js";

const userIdSchema = z.number().int().positive().max(4_294_967_295);
const settlementIdSchema = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine(
    (id) => BigInt(id) <= 9_223_372_036_854_775_807n,
    "Invalid settlement ID.",
  );
const paymentMethodIdSchema = z
  .union([
    z.string().regex(/^[1-9]\d{0,18}$/),
    z.number().int().positive().safe().transform(String),
  ])
  .refine(
    (id) => BigInt(id) <= 9_223_372_036_854_775_807n,
    "Invalid payment method ID.",
  )
  .transform(String);

const moneySchema = z
  .number()
  .finite()
  .positive()
  .max(99_999_999.99)
  .refine((value) => /^\d{1,8}(?:\.\d{1,2})?$/.test(String(value)), {
    message: "Amount must have at most two decimal places.",
  });

const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const createSettlementShape = {
  memberId: userIdSchema,
  payerId: userIdSchema,
  payeeId: userIdSchema,
  paymentMethod: z.enum(SETTLEMENT_PAYMENT_METHOD),
  paymentMethodId: paymentMethodIdSchema.nullable().optional(),
  transactionReference: optionalText(150),
  note: optionalText(2_000),
  idempotencyKey: z.string().trim().min(1).max(100).optional(),
};

export const createSettlementSchema = z
  .object({
    ...createSettlementShape,
    amount: moneySchema.optional(),
    currency: z.literal("BDT").optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.payerId === value.payeeId) {
      context.addIssue({
        code: "custom",
        path: ["payeeId"],
        message: "Payer and payee must be different users.",
      });
    }
  });

export const createSettlementFromCalculationSchema = z
  .object(createSettlementShape)
  .strict()
  .superRefine((value, context) => {
    if (value.payerId === value.payeeId) {
      context.addIssue({
        code: "custom",
        path: ["payeeId"],
        message: "Payer and payee must be different users.",
      });
    }
  });

export const updateSettlementSchema = z
  .object({
    transactionReference: optionalText(150),
    note: optionalText(2_000),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one editable field is required.",
  });

export const cancelSettlementSchema = z
  .object({
    reason: z.string().trim().min(1).max(2_000),
  })
  .strict();

// The old UI sent COMPLETED or CANCELLED; both are still accepted and mapped
const LEGACY_RESOLUTION_OUTCOME = {
  COMPLETED: "VERIFIED_COMPLETED",
  CANCELLED: "CANCELLED_NO_PAYMENT",
} as const;

const resolutionOutcomeSchema = z
  .enum([...SETTLEMENT_RESOLUTION_OUTCOME, "COMPLETED", "CANCELLED"] as const)
  .transform(
    (value): SettlementResolutionOutcome =>
      value === "COMPLETED" || value === "CANCELLED"
        ? LEGACY_RESOLUTION_OUTCOME[value]
        : value,
  );

export const resolveSettlementDisputeSchema = z
  .object({
    outcome: resolutionOutcomeSchema,
    reason: z.string().trim().min(1).max(2_000),
    reference: z.string().trim().min(1).max(150).nullable().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (isResolutionReferenceRequired(value.outcome) && !value.reference) {
      context.addIssue({
        code: "custom",
        path: ["reference"],
        message: "A reference is required for this resolution outcome.",
      });
    }
  });

export const escalateSettlementDisputeSchema = z
  .object({
    reason: z.string().trim().min(1).max(2_000),
  })
  .strict();

export const settlementIdParamSchema = z
  .object({ id: settlementIdSchema })
  .strict();

const settlementQueryShape = {
  status: z.enum(SETTLEMENT_STATUS).optional(),
  memberId: z.coerce.number().int().positive().max(4_294_967_295).optional(),
  payerId: z.coerce.number().int().positive().max(4_294_967_295).optional(),
  payeeId: z.coerce.number().int().positive().max(4_294_967_295).optional(),
  paymentMethod: z.enum(SETTLEMENT_PAYMENT_METHOD).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
};

const validateDateRange = (
  value: {
    startDate?: Date | undefined;
    endDate?: Date | undefined;
  },
  context: z.RefinementCtx,
) => {
  if (
    value.startDate &&
    value.endDate &&
    value.startDate.getTime() > value.endDate.getTime()
  ) {
    context.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "End date must be on or after start date.",
    });
  }
};

export const settlementListQuerySchema = z
  .object({
    ...settlementQueryShape,
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(["createdAt", "amount", "status"]).default("createdAt"),
    sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
  })
  .strict()
  .superRefine(validateDateRange);

export const settlementSummaryQuerySchema = z
  .object(settlementQueryShape)
  .strict()
  .superRefine(validateDateRange);

export type CreateSettlementBody = z.infer<typeof createSettlementSchema>;
export type CreateSettlementFromCalculationBody = z.infer<
  typeof createSettlementFromCalculationSchema
>;
export type UpdateSettlementBody = z.infer<typeof updateSettlementSchema>;
export type CancelSettlementBody = z.infer<typeof cancelSettlementSchema>;
export type ResolveSettlementDisputeBody = z.infer<
  typeof resolveSettlementDisputeSchema
>;
export type EscalateSettlementDisputeBody = z.infer<
  typeof escalateSettlementDisputeSchema
>;

export const newSettlementAttemptSchema = z
  .object({
    paymentMethod: z.enum(SETTLEMENT_PAYMENT_METHOD).optional(),
    paymentMethodId: paymentMethodIdSchema.nullable().optional(),
    note: optionalText(2_000),
    idempotencyKey: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

export const mySettlementListQuerySchema = z
  .object({
    status: z.enum(SETTLEMENT_STATUS).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
  })
  .strict();
