import { z } from "zod";

export const moduleAccessKeyParamsSchema = z.object({
  moduleKey: z
    .string()
    .trim()
    .min(1, "Module key is required.")
    .max(100, "Module key is too long."),
});

export const updateModuleAccessSchema = z.object({
  accessMode: z.enum(["FREE", "PAID"]),
});
