import {
  AUDIT_LOG_ACTIONS,
  AUDIT_LOG_ENTITY_TYPES,
  type AuditLogAction,
  type AuditLogEntityType,
} from "./auditLog.model.js";

export const AUDIT_ACTION = AUDIT_LOG_ACTIONS;
export const AUDIT_ENTITY_TYPE = AUDIT_LOG_ENTITY_TYPES;

export type { AuditLogAction, AuditLogEntityType };

export interface IAuditLogCreateInput {
  tenantId: number | null;
  actorId: number | null;
  action: AuditLogAction;
  entityType: AuditLogEntityType;
  entityId: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface IAuditLogQuery {
  tenantId: number;
  actorId?: number;
  action?: AuditLogAction;
  entityType?: AuditLogEntityType;
  entityId?: string;
  startDate?: Date;
  endDate?: Date;
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
}

export interface IAuditLogScope {
  tenantId: number;
}

export interface IAuditLogResponse {
  id: string;
  tenantId: number | null;
  actorId: number | null;
  action: AuditLogAction;
  entityType: AuditLogEntityType;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  actor?: {
    id: number;
    name: string | null;
    email: string;
  };
}

export type IAuditLogPagination = Pick<
  IAuditLogQuery,
  "page" | "limit" | "sortOrder"
>;
