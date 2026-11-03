import { formatStatusLabel } from "@/shared/utils/status.utils";

import {
  AUDIT_LOG_ACTIONS,
  AUDIT_LOG_ENTITY_TYPES,
} from "../types/auditLog.types";
import type {
  AuditLogFilterValues,
  AuditLogSortOrder,
} from "../types/auditLogFilter.types";

export const DEFAULT_AUDIT_LOG_FILTERS: AuditLogFilterValues = {
  sortOrder: "DESC",
};

interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}

// The first option has an empty value, it means "no filter"
const withAll = (label: string, options: SelectOption[]): SelectOption[] => [
  { label, value: "" },
  ...options,
];

export const AUDIT_ACTION_OPTIONS = withAll(
  "All actions",
  AUDIT_LOG_ACTIONS.map((action) => ({
    label: formatStatusLabel(action),
    value: action,
  })),
);

export const AUDIT_ENTITY_TYPE_OPTIONS = withAll(
  "All entities",
  AUDIT_LOG_ENTITY_TYPES.map((entityType) => ({
    label: formatStatusLabel(entityType),
    value: entityType,
  })),
);

export const AUDIT_SORT_OPTIONS: SelectOption<AuditLogSortOrder>[] = [
  { label: "Newest first", value: "DESC" },
  { label: "Oldest first", value: "ASC" },
];
