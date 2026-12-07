import { z } from "zod";

export const registerSchema = z.object({
  messName: z.string().min(4),
  name: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  tenantSlug: z.string().optional(),
});

export const verifyEmailParamsSchema = z.object({
  token: z.string().min(1),
});
