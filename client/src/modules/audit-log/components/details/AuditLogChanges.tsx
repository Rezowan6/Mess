import { useMemo, useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Table, type TableColumn } from "@/shared/components/ui/Table";
import { cn } from "@/shared/utils/cn";

import { formatFieldLabel } from "../../configs/auditLog.display";
import { buildChangeSummary, type ChangeKind } from "../../utils/auditLog.diff";
import { AuditLogValue } from "./AuditLogValue";

type RawRecord = Record<string, unknown> | null | undefined;

interface Props {
  oldValues: RawRecord;
  newValues: RawRecord;
}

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

  const columns = useMemo<TableColumn<(typeof visibleRows)[number]>[]>(() => {
    const result: TableColumn<(typeof visibleRows)[number]>[] = [
      {
        key: "key",
        title: "Field",
        render: (row) => (
          <span className="whitespace-nowrap text-xs font-medium text-theme-text-muted">
            {formatFieldLabel(row.key)}
          </span>
        ),
      },
    ];

    if (showBefore) {
      result.push({
        key: "before",
        title: "Before",
        render: (row) => (
          <div
            className={cn(
              isComparison ? BEFORE_TONE[row.kind] : "text-theme-text",
            )}
          >
            <AuditLogValue field={row.key} value={row.before} />
          </div>
        ),
      });
    }

    if (showAfter) {
      result.push({
        key: "after",
        title: "After",
        render: (row) => (
          <div
            className={cn(
              isComparison ? AFTER_TONE[row.kind] : "text-theme-text",
            )}
          >
            <AuditLogValue field={row.key} value={row.after} />
          </div>
        ),
      });
    }

    return result;
  }, [showBefore, showAfter, isComparison]);

  if (!rows.length) {
    return (
      <p className="rounded-theme-lg border border-dashed border-theme-border p-6 text-center text-sm text-theme-text-muted">
        No values were recorded for this event.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs text-theme-text-muted">
        <p>
          {isComparison
            ? `${changedCount} of ${rows.length} fields changed`
            : `${rows.length} fields recorded`}
        </p>

        {isComparison && unchangedCount > 0 && (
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
        <Table columns={columns} data={visibleRows} rowKey="key" striped />
      ) : (
        <p className="rounded-theme-lg border border-theme-border bg-theme-surface p-6 text-center text-sm text-theme-text-muted">
          No fields changed.
        </p>
      )}
    </div>
  );
};
