import { X } from "lucide-react";

import { cn } from "@/shared/utils/cn";

import type { AuditLogFilterChip } from "../../types/auditLogFilter.types";

interface Props {
  chips: AuditLogFilterChip[];
  onRemove: (key: AuditLogFilterChip["key"]) => void;
  className?: string;
}

export const AuditLogFilterChips = ({ chips, onRemove, className }: Props) => (
  <ul
    aria-label="Active filters"
    className={cn("flex gap-2 overflow-x-auto pb-1", className)}
  >
    {chips.map((chip) => (
      <li key={chip.key} className="shrink-0">
        <button
          type="button"
          onClick={() => onRemove(chip.key)}
          aria-label={`Remove ${chip.label} filter`}
          className="inline-flex items-center gap-1.5 rounded-full border border-theme-border bg-theme-surface-hover py-1 pl-2.5 pr-2 text-xs transition-colors hover:border-theme-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40"
        >
          <span className="text-theme-text-muted">{chip.label}:</span>
          <span className="font-medium text-theme-text">{chip.value}</span>
          <X size={12} aria-hidden="true" className="text-theme-text-muted" />
        </button>
      </li>
    ))}
  </ul>
);
