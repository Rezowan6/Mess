import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useId, useMemo, useState, type FormEvent } from "react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button/Button";
import { cn } from "@/shared/utils/cn";
import { getLocalDate } from "@/shared/utils/date.utils";

import { DEFAULT_AUDIT_LOG_FILTERS } from "../configs/auditLog.filters";
import type {
  AuditLogFilterDraft,
  AuditLogFilterValues,
} from "../types/auditLogFilter.types";
import {
  countActiveFilters,
  fromDraft,
  getActiveFilterChips,
  removeFilter,
  toDraft,
  validateDraft,
} from "../utils/auditLog.filters";
import { AuditLogFilterChips } from "./filters/AuditLogFilterChips";
import { AuditLogFilterFields } from "./filters/AuditLogFilterFields";

interface AuditLogFiltersProps {
  /** The filters that are applied right now */
  filters: AuditLogFilterValues;
  onApply: (next: AuditLogFilterValues) => void;
  onReset: () => void;
}

export const AuditLogFilters = ({
  filters,
  onApply,
  onReset,
}: AuditLogFiltersProps) => {
  const panelId = useId();

  // Phone only: whether the fields are open. On a large screen they are always visible.
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<AuditLogFilterDraft>(() =>
    toDraft(filters),
  );

  // When the applied filters change from outside (reset, chip removed), the inputs follow.
  // This is the recommended way to adjust state to new props without an effect.
  const [syncedFilters, setSyncedFilters] = useState(filters);

  if (syncedFilters !== filters) {
    setSyncedFilters(filters);
    setDraft(toDraft(filters));
  }

  const errors = useMemo(() => validateDraft(draft), [draft]);
  const chips = useMemo(() => getActiveFilterChips(filters), [filters]);

  const activeCount = countActiveFilters(filters);
  const hasErrors = Object.keys(errors).length > 0;
  const isDirty = JSON.stringify(draft) !== JSON.stringify(toDraft(filters));

  const handleFieldChange = <K extends keyof AuditLogFilterDraft>(
    key: K,
    value: AuditLogFilterDraft[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (hasErrors) return;

    onApply(fromDraft(draft));
    setIsOpen(false);
  };

  const handleReset = () => {
    setDraft(toDraft(DEFAULT_AUDIT_LOG_FILTERS));
    onReset();
    setIsOpen(false);
  };

  return (
    <section
      aria-label="Audit log filters"
      className="rounded-theme-lg border border-theme-border bg-theme-surface"
    >
      {/* Phone: one slim bar instead of seven fields */}
      <div className="flex items-center gap-2 p-3 lg:hidden">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((current) => !current)}
          className="flex h-10 flex-1 items-center justify-between gap-2 rounded-theme-md border border-theme-border bg-theme-surface px-3 text-sm font-medium text-theme-text transition-colors hover:bg-theme-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal
              size={16}
              aria-hidden="true"
              className="text-theme-text-muted"
            />
            Filters
            {activeCount > 0 && (
              <Badge size="sm" variant="primary">
                {activeCount}
              </Badge>
            )}
          </span>

          <ChevronDown
            size={16}
            aria-hidden="true"
            className={cn(
              "text-theme-text-muted transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="shrink-0 rounded-theme-md px-2 py-2 text-sm font-medium text-theme-info hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40"
          >
            Reset
          </button>
        )}
      </div>

      {/* Phone, closed: what is filtered, each one removable with a tap */}
      {!isOpen && chips.length > 0 && (
        <AuditLogFilterChips
          chips={chips}
          onRemove={(key) => onApply(removeFilter(filters, key))}
          className="px-3 pb-3 lg:hidden"
        />
      )}

      <form
        id={panelId}
        onSubmit={handleSubmit}
        noValidate
        className={cn(isOpen ? "block" : "hidden", "lg:block")}
      >
        <AuditLogFilterFields
          draft={draft}
          errors={errors}
          today={getLocalDate()}
          onFieldChange={handleFieldChange}
        />

        <div className="grid grid-cols-2 gap-2 border-t border-theme-border p-3 sm:p-4 lg:flex lg:justify-end">
          <Button
            type="button"
            variant="outline"
            leftIcon={<RotateCcw size={16} />}
            disabled={activeCount === 0 && !isDirty}
            onClick={handleReset}
          >
            Reset
          </Button>

          <Button type="submit" disabled={!isDirty || hasErrors}>
            Apply filters
          </Button>
        </div>
      </form>
    </section>
  );
};
