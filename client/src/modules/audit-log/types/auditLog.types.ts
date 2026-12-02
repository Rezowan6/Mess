import type { ApiResponse } from "@/shared/types/api.types";

export const AUDIT_LOG_ACTIONS = [
  "SETTLEMENT_CREATED",
  "SETTLEMENT_PAID",
  "SETTLEMENT_CONFIRMED",
  "SETTLEMENT_CANCELLED",
  "SETTLEMENT_DISPUTED",
  "SETTLEMENT_UPDATED",
  "SETTLEMENT_DISPUTE_RESOLVED",
  "SETTLEMENT_DISPUTE_ESCALATED",
  "PAYMENT_METHOD_CREATED",
  "PAYMENT_METHOD_UPDATED",
  "PAYMENT_METHOD_DELETED",
] as const;

export const AUDIT_LOG_ENTITY_TYPES = ["SETTLEMENT", "PAYMENT_METHOD"] as const;

export type AuditLogAction = (typeof AUDIT_LOG_ACTIONS)[number];
export type AuditLogEntityType = (typeof AUDIT_LOG_ENTITY_TYPES)[number];

export interface IAuditLogActor {
  id: number;
  name: string | null;
  email: string;
  avatar: string | null;
}

export interface IAuditLogRecord {
  id: string;
  tenantId: number;
  actorId: number;
  action: AuditLogAction;
  entityType: AuditLogEntityType;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  actor?: IAuditLogActor;
}

export interface IAuditLogListParams {
  page?: number;
  limit?: number;
  sortOrder?: "ASC" | "DESC";
  actorId?: number;
  action?: AuditLogAction;
  entityType?: AuditLogEntityType;
  entityId?: string;
  startDate?: string;
  endDate?: string;
}

export type IAuditLogListResponse = ApiResponse<IAuditLogRecord[]>;
export type IAuditLogDetailResponse = ApiResponse<IAuditLogRecord>;
