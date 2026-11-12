import { ArrowDown, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/utils/cn";

import { formatFieldLabel } from "../../configs/auditLog.display";
import type { ChangeKind, ChangeRow } from "../../utils/auditLog.diff";
import { AuditLogValue } from "./AuditLogValue";

// Red for what was removed, green for what is new. Full class names, so Tailwind can find them.
const BEFORE_TONE: Record<ChangeKind, string> = {
  changed: "text-theme-danger",
  removed: "text-theme-danger",
  added: "text-theme-text-muted",
  unchanged: "text-theme-text",
};

const AFTER_TONE: Record<ChangeKind, string> = {
  changed: "font-medium text-theme-success",
  added: "font-medium text-theme-success",
  removed: "text-theme-text-muted",
  unchanged: "text-theme-text",
};

interface ValueBoxProps {
  label: string;
  tone: string;
  children: ReactNode;
}

const ValueBox = ({ label, tone, children }: ValueBoxProps) => (
  <div className="min-w-0 rounded-theme-md bg-theme-surface-hover p-3">
    <p className="text-xs text-theme-text-muted">{label}</p>

    <div className={cn("mt-1 break-words text-sm", tone)}>{children}</div>
  </div>
);

interface Props {
  row: ChangeRow;
}

export const AuditLogChangeRow = ({ row }: Props) => (
  <li className="rounded-theme-lg border border-theme-border bg-theme-surface p-3.5">
    <p className="mb-2 text-xs font-medium text-theme-text-muted">
      {formatFieldLabel(row.key)}
    </p>

    <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
      <ValueBox label="Before" tone={BEFORE_TONE[row.kind]}>
        <AuditLogValue field={row.key} value={row.before} />
      </ValueBox>

      <span
        aria-hidden="true"
        className="flex justify-center text-theme-text-muted"
      >
        <ArrowDown size={18} className="sm:hidden" />
        <ArrowRight size={18} className="hidden sm:block" />
      </span>

      <ValueBox label="After" tone={AFTER_TONE[row.kind]}>
        <AuditLogValue field={row.key} value={row.after} />
      </ValueBox>
    </div>
  </li>
);
