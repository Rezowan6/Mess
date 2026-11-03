import { formatStatusLabel } from "@/shared/utils/status.utils";

import { DEFAULT_AUDIT_LOG_FILTERS } from "../configs/auditLog.filters";
import {
  AUDIT_LOG_ACTIONS,
  AUDIT_LOG_ENTITY_TYPES,
} from "../types/auditLog.types";
import type {
  AuditLogFilterChip,
  AuditLogFilterDraft,
  AuditLogFilterErrors,
  AuditLogFilterValues,
} from "../types/auditLogFilter.types";

const POSITIVE_INTEGER = /^[1-9]\d*$/;

const isOneOf = <T extends string>(
  list: readonly T[],
  value: string,
): value is T => (list as readonly string[]).includes(value);

export const toDraft = (
  filters: AuditLogFilterValues,
): AuditLogFilterDraft => ({
  actorId: filters.actorId !== undefined ? String(filters.actorId) : "",
  action: filters.action ?? "",
  entityType: filters.entityType ?? "",
  entityId: filters.entityId ?? "",
  startDate: filters.startDate ?? "",
  endDate: filters.endDate ?? "",
  sortOrder: filters.sortOrder,
});

export const fromDraft = (
  draft: AuditLogFilterDraft,
): AuditLogFilterValues => ({
  actorId: draft.actorId ? Number(draft.actorId) : undefined,
  action: isOneOf(AUDIT_LOG_ACTIONS, draft.action) ? draft.action : undefined,
  entityType: isOneOf(AUDIT_LOG_ENTITY_TYPES, draft.entityType)
    ? draft.entityType
    : undefined,
  entityId: draft.entityId || undefined,
  startDate: draft.startDate || undefined,
  endDate: draft.endDate || undefined,
  sortOrder: draft.sortOrder,
});

export const validateDraft = (
  draft: AuditLogFilterDraft,
): AuditLogFilterErrors => {
  const errors: AuditLogFilterErrors = {};

  if (draft.actorId && !POSITIVE_INTEGER.test(draft.actorId)) {
    errors.actorId = "Enter a valid ID";
  }

  if (draft.entityId && !POSITIVE_INTEGER.test(draft.entityId)) {
    errors.entityId = "Enter a valid ID";
  }

  // YYYY-MM-DD strings compare correctly as text
  if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
    errors.endDate = "End date must be on or after the start date";
  }

  return errors;
};

export const countActiveFilters = (filters: AuditLogFilterValues): number =>
  [
    filters.actorId,
    filters.action,
    filters.entityType,
    filters.entityId,
    filters.startDate,
    filters.endDate,
  ].filter((value) => value !== undefined).length +
  (filters.sortOrder !== DEFAULT_AUDIT_LOG_FILTERS.sortOrder ? 1 : 0);

export const getActiveFilterChips = (
  filters: AuditLogFilterValues,
): AuditLogFilterChip[] => {
  const chips: AuditLogFilterChip[] = [];

  if (filters.actorId !== undefined) {
    chips.push({
      key: "actorId",
      label: "Actor",
      value: `#${filters.actorId}`,
    });
  }

  if (filters.action) {
    chips.push({
      key: "action",
      label: "Action",
      value: formatStatusLabel(filters.action),
    });
  }

  if (filters.entityType) {
    chips.push({
      key: "entityType",
      label: "Entity",
      value: formatStatusLabel(filters.entityType),
    });
  }

  if (filters.entityId) {
    chips.push({
      key: "entityId",
      label: "Entity ID",
      value: `#${filters.entityId}`,
    });
  }

  if (filters.startDate) {
    chips.push({ key: "startDate", label: "From", value: filters.startDate });
  }

  if (filters.endDate) {
    chips.push({ key: "endDate", label: "To", value: filters.endDate });
  }

  if (filters.sortOrder !== DEFAULT_AUDIT_LOG_FILTERS.sortOrder) {
    chips.push({ key: "sortOrder", label: "Sort", value: "Oldest first" });
  }

  return chips;
};

// Removing the sort chip brings back the default sort, the others are simply cleared
export const removeFilter = (
  filters: AuditLogFilterValues,
  key: keyof AuditLogFilterValues,
): AuditLogFilterValues => {
  const next: AuditLogFilterValues = {
    ...filters,
    sortOrder:
      key === "sortOrder"
        ? DEFAULT_AUDIT_LOG_FILTERS.sortOrder
        : filters.sortOrder,
  };

  if (key !== "sortOrder") delete next[key];

  return next;
};

// Only the filters that have a value are sent
export const toAuditLogQueryParams = (
  filters: AuditLogFilterValues,
  page: number,
  limit: number,
): Record<string, string | number> => ({
  page,
  limit,
  sortOrder: filters.sortOrder,
  ...(filters.actorId !== undefined && { actorId: filters.actorId }),
  ...(filters.action && { action: filters.action }),
  ...(filters.entityType && { entityType: filters.entityType }),
  ...(filters.entityId && { entityId: filters.entityId }),
  ...(filters.startDate && { startDate: filters.startDate }),
  ...(filters.endDate && { endDate: filters.endDate }),
});
