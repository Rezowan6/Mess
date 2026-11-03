import type { IAuditLogListParams } from "../types/auditLog.types";

export const auditLogs = {
  all: (tenantId?: number) => ["audit-logs", tenantId] as const,

  list: (tenantId?: number, params?: IAuditLogListParams) =>
    ["audit-logs", tenantId, "list", params ?? {}] as const,

  detail: (tenantId?: number, id?: string) =>
    ["audit-logs", tenantId, "detail", id] as const,

  entity: (tenantId?: number, entityType?: string, entityId?: string | number) =>
    ["audit-logs", tenantId, "entity", entityType, entityId] as const,

  actor: (tenantId?: number, actorId?: number) =>
    ["audit-logs", tenantId, "actor", actorId] as const,
};
