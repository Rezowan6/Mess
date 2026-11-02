import { z } from "zod";
import { AUDIT_ACTION, AUDIT_ENTITY_TYPE } from "./auditLog.interface.js";

const bigintId = z
  .string()
  .regex(/^[1-9]\d{0,19}$/, "ID must be a positive integer");

const positiveInt = z.coerce
  .number()
  .int("Must be a whole number")
  .positive("Must be greater than zero");

const paginationQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortOrder: z.enum(["ASC", "DESC"]).default("DESC"),
});

const dateQuery = z
  .string()
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "Must be a valid date",
  )
  .transform((value) => new Date(value))
  .optional();

export const auditLogListQuerySchema = z
  .strictObject({
    ...paginationQuerySchema.shape,
    actorId: positiveInt.optional(),
    action: z.enum(AUDIT_ACTION).optional(),
    entityType: z.enum(AUDIT_ENTITY_TYPE).optional(),
    entityId: bigintId.optional(),
    startDate: dateQuery,
    endDate: dateQuery,
  })
  .refine(
    ({ startDate, endDate }) =>
      startDate === undefined ||
      endDate === undefined ||
      startDate <= endDate,
    {
      path: ["endDate"],
      error: "End date must be on or after start date",
    },
  );

export const auditLogIdParamSchema = z.strictObject({
  id: bigintId,
});

export const entityAuditParamSchema = z.strictObject({
  entityType: z.enum(AUDIT_ENTITY_TYPE),
  entityId: bigintId,
});

export const entityAuditQuerySchema = paginationQuerySchema;

export const actorAuditParamSchema = z.strictObject({
  actorId: positiveInt,
});

export const actorAuditQuerySchema = paginationQuerySchema;

export type AuditLogListQuery = z.infer<typeof auditLogListQuerySchema>;
export type AuditLogPaginationQuery = z.infer<typeof paginationQuerySchema>;
