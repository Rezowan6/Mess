import type { AuditLogAction, AuditLogEntityType } from "./auditLog.types";

export type AuditLogSortOrder = "ASC" | "DESC";

// Only what the user can choose. The page number and the page size are not filters.
export interface AuditLogFilterValues {
  actorId?: number;
  action?: AuditLogAction;
  entityType?: AuditLogEntityType;
  entityId?: string;
  startDate?: string;
  endDate?: string;
  sortOrder: AuditLogSortOrder;
}

// What the inputs hold while the user is typing, before Apply. Everything is a string.
export interface AuditLogFilterDraft {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  startDate: string;
  endDate: string;
  sortOrder: AuditLogSortOrder;
}

export type AuditLogFilterErrors = Partial<
  Record<keyof AuditLogFilterDraft, string>
>;

export interface AuditLogFilterChip {
  key: keyof AuditLogFilterValues;
  label: string;
  value: string;
}
