import { z } from "zod";

import { AUDIT_LOG_ACTIONS, AUDIT_LOG_ENTITY_TYPES } from "../types/auditLog.types";

export const auditLogFilterSchema = z.object({
  actorId: z.union([
    z.coerce.number().int().positive(),
    z.literal(""),
  ]).optional(),
  action: z.union([z.enum(AUDIT_LOG_ACTIONS), z.literal("")]).optional(),
  entityType: z
    .union([z.enum(AUDIT_LOG_ENTITY_TYPES), z.literal("")])
    .optional(),
  entityId: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
});

export type AuditLogFilterSchema = z.infer<typeof auditLogFilterSchema>;
