import { z } from "zod";

export const subscriptionPlanChangeSchema = z.object({
  planId: z.coerce.number().int().positive(),
});

export const subscriptionCancelSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
