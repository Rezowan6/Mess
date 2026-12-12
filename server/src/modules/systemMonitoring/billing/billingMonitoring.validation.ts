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
