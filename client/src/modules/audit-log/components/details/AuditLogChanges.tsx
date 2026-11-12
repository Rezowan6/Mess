import { useMemo, useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { DetailRow } from "@/shared/data-display/DetailRow";

import { formatFieldLabel } from "../../configs/auditLog.display";
import { buildChangeSummary } from "../../utils/auditLog.diff";
import { AuditLogChangeRow } from "./AuditLogChangeRow";
import { AuditLogValue } from "./AuditLogValue";

type RawRecord = Record<string, unknown> | null | undefined;

interface Props {
  oldValues: RawRecord;
  newValues: RawRecord;
}

export const AuditLogChanges = ({ oldValues, newValues }: Props) => {
  const [showUnchanged, setShowUnchanged] = useState(false);

  const { rows, showBefore, showAfter, changedCount } = useMemo(
    () => buildChangeSummary(oldValues, newValues),
    [oldValues, newValues],
  );

  const isComparison = showBefore && showAfter;
  const unchangedCount = rows.length - changedCount;

  const visibleRows = useMemo(
    () =>
      isComparison && !showUnchanged
        ? rows.filter((row) => row.kind !== "unchanged")
        : rows,
    [rows, isComparison, showUnchanged],
  );

  if (rows.length === 0) {
    return (
      <p className="rounded-theme-lg border border-dashed border-theme-border p-6 text-center text-sm text-theme-text-muted">
        No values were recorded for this event.
      </p>
    );
  }

  // Created: only new values. Deleted: only old values. No before and after to compare.
  if (!isComparison) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-theme-text-muted">
          {rows.length} {showAfter ? "fields recorded" : "fields removed"}
        </p>

        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <DetailRow key={row.key} label={formatFieldLabel(row.key)}>
              <AuditLogValue
                field={row.key}
                value={showAfter ? row.after : row.before}
              />
            </DetailRow>
          ))}
        </dl>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-xs text-theme-text-muted">
        <p>
          {changedCount} of {rows.length} fields changed
        </p>

        {unchangedCount > 0 && (
          <Button
            unstyled
            className="font-medium text-theme-info hover:underline"
            onClick={() => setShowUnchanged((previous) => !previous)}
          >
            {showUnchanged
              ? "Hide unchanged fields"
              : `Show unchanged fields (${unchangedCount})`}
          </Button>
        )}
      </div>

      {visibleRows.length > 0 ? (
        <ul className="space-y-3">
          {visibleRows.map((row) => (
            <AuditLogChangeRow key={row.key} row={row} />
          ))}
        </ul>
      ) : (
        <p className="rounded-theme-lg border border-theme-border bg-theme-surface p-6 text-center text-sm text-theme-text-muted">
          No fields changed.
        </p>
      )}
    </div>
  );
};
