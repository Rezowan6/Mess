import { Button } from "@/shared/components/ui/Button/Button";
import { Input } from "@/shared/components/ui/Input";

import {
  AUDIT_LOG_ACTIONS,
  AUDIT_LOG_ENTITY_TYPES,
  type AuditLogAction,
  type AuditLogEntityType,
} from "../types/auditLog.types";

export interface AuditLogFilterState {
  actorId?: number;
  action?: AuditLogAction;
  entityType?: AuditLogEntityType;
  entityId?: string;
  startDate?: string;
  endDate?: string;
  page: number;
  limit: number;
  sortOrder: "ASC" | "DESC";
}

interface AuditLogFiltersProps {
  filters: AuditLogFilterState;
  onChange: (next: Partial<AuditLogFilterState>) => void;
  onReset: () => void;
}

export const AuditLogFilters = ({
  filters,
  onChange,
  onReset,
}: AuditLogFiltersProps) => {
  return (
    <div className="rounded-theme-xl border border-theme-border bg-theme-surface p-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <Input
          label="Actor ID"
          type="number"
          value={filters.actorId ?? ""}
          onChange={(event) =>
            onChange({
              actorId: event.target.value ? Number(event.target.value) : undefined,
              page: 1,
            })
          }
          placeholder="Filter by actor"
        />

        <div className="space-y-1.5">
          <label className="block px-1 text-sm font-medium text-theme-text">
            Action
          </label>
          <select
            className="h-11 w-full rounded-theme-md border border-theme-input-border bg-theme-input px-3 text-sm text-theme-text outline-none focus:border-theme-input-focus"
            value={filters.action ?? ""}
            onChange={(event) =>
              onChange({
                action: (event.target.value || undefined) as AuditLogAction | undefined,
                page: 1,
              })
            }
          >
            <option value="">All actions</option>
            {AUDIT_LOG_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block px-1 text-sm font-medium text-theme-text">
            Entity type
          </label>
          <select
            className="h-11 w-full rounded-theme-md border border-theme-input-border bg-theme-input px-3 text-sm text-theme-text outline-none focus:border-theme-input-focus"
            value={filters.entityType ?? ""}
            onChange={(event) =>
              onChange({
                entityType: (event.target.value || undefined) as AuditLogEntityType | undefined,
                page: 1,
              })
            }
          >
            <option value="">All entities</option>
            {AUDIT_LOG_ENTITY_TYPES.map((entityType) => (
              <option key={entityType} value={entityType}>
                {entityType}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Entity ID"
          type="text"
          value={filters.entityId ?? ""}
          onChange={(event) =>
            onChange({
              entityId: event.target.value || undefined,
              page: 1,
            })
          }
          placeholder="Filter by entity"
        />

        <Input
          label="Start date"
          type="date"
          value={filters.startDate ?? ""}
          onChange={(event) =>
            onChange({
              startDate: event.target.value || undefined,
              page: 1,
            })
          }
        />

        <Input
          label="End date"
          type="date"
          value={filters.endDate ?? ""}
          onChange={(event) =>
            onChange({
              endDate: event.target.value || undefined,
              page: 1,
            })
          }
        />
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="outline" onClick={onReset}>
          Reset filters
        </Button>
      </div>
    </div>
  );
};
