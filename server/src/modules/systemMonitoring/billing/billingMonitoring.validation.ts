import { z } from "zod";

export const reconcilePaymentSchema = z.object({
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  idempotencyKey: z.string().min(16).optional(),
});

export const retryActivationSchema = z.object({
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  idempotencyKey: z.string().min(16).optional(),
});

export const recheckModuleAccessSchema = z.object({
  tenantId: z.number().int().positive(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
});

export const jobIdParamSchema = z.object({
  jobId: z.string().regex(/^\d+$/).transform(Number),
});

export const paymentIdParamSchema = z.object({
  paymentId: z.string().regex(/^\d+$/).transform(Number),
});

export const subscriptionIdParamSchema = z.object({
  subscriptionId: z.string().regex(/^\d+$/).transform(Number),
});


const booleanQuery = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean().optional());

export const billingListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  tenantId: z.string().regex(/^\\d+$/).optional(),
  status: z.string().trim().min(1).optional(),
  gateway: z.string().trim().min(1).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  needsAttention: booleanQuery,
});

export type BillingListQuery = z.infer<typeof billingListQuerySchema>;
