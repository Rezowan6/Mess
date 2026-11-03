import { Input } from "@/shared/components/ui/Input";
import { Select } from "@/shared/components/ui/Select";

import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_ENTITY_TYPE_OPTIONS,
  AUDIT_SORT_OPTIONS,
} from "../../configs/auditLog.filters";
import type {
  AuditLogFilterDraft,
  AuditLogFilterErrors,
  AuditLogSortOrder,
} from "../../types/auditLogFilter.types";

type FieldChange = <K extends keyof AuditLogFilterDraft>(
  key: K,
  value: AuditLogFilterDraft[K],
) => void;

interface Props {
  draft: AuditLogFilterDraft;
  errors: AuditLogFilterErrors;
  /** The latest date that can be chosen (an audit event can never be in the future) */
  today: string;
  onFieldChange: FieldChange;
}

const digitsOnly = (value: string) => value.replace(/\D/g, "");

export const AuditLogFilterFields = ({
  draft,
  errors,
  today,
  onFieldChange,
}: Props) => (
  // Two columns on a phone, so all the fields fit in four short rows
  <div className="grid grid-cols-2 gap-3 p-3 sm:p-4 lg:grid-cols-4">
    <Input
      label="Actor ID"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="e.g. 3"
      value={draft.actorId}
      error={errors.actorId}
      onChange={(event) =>
        onFieldChange("actorId", digitsOnly(event.target.value))
      }
    />

    <Input
      label="Entity ID"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="e.g. 1"
      value={draft.entityId}
      error={errors.entityId}
      onChange={(event) =>
        onFieldChange("entityId", digitsOnly(event.target.value))
      }
    />

    <Select
      label="Action"
      options={AUDIT_ACTION_OPTIONS}
      value={draft.action}
      onChange={(event) => onFieldChange("action", event.target.value)}
    />

    <Select
      label="Entity type"
      options={AUDIT_ENTITY_TYPE_OPTIONS}
      value={draft.entityType}
      onChange={(event) => onFieldChange("entityType", event.target.value)}
    />

    <Input
      label="From"
      type="date"
      max={draft.endDate || today}
      value={draft.startDate}
      onChange={(event) => onFieldChange("startDate", event.target.value)}
    />

    <Input
      label="To"
      type="date"
      min={draft.startDate || undefined}
      max={today}
      value={draft.endDate}
      error={errors.endDate}
      onChange={(event) => onFieldChange("endDate", event.target.value)}
    />

    <Select
      label="Sort"
      options={AUDIT_SORT_OPTIONS}
      value={draft.sortOrder}
      onChange={(event) =>
        onFieldChange("sortOrder", event.target.value as AuditLogSortOrder)
      }
    />
  </div>
);
