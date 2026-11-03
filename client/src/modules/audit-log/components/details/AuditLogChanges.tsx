import { useMemo, useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { cn } from "@/shared/utils/cn";

import { formatFieldLabel } from "../../configs/auditLog.display";
import { buildChangeSummary, type ChangeKind } from "../../utils/auditLog.diff";
import { AuditLogValue } from "./AuditLogValue";

type RawRecord = Record<string, unknown> | null | undefined;

interface Props {
  oldValues: RawRecord;
  newValues: RawRecord;
}

// Red for what was removed, green for what is new. Only used when there is a real before and after.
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

  if (rows.length === 0) {
    return (
      <p className="rounded-theme-lg border border-dashed border-theme-border p-6 text-center text-sm text-theme-text-muted">
        No values were recorded for this event.
      </p>
    );
  }

  const isComparison = showBefore && showAfter;
  const unchangedCount = rows.length - changedCount;

  const visibleRows =
    isComparison && !showUnchanged
      ? rows.filter((row) => row.kind !== "unchanged")
      : rows;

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

      <div className="overflow-x-auto rounded-theme-lg border border-theme-table-border">
        <table className="w-full min-w-max border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="bg-theme-table-header text-xs text-theme-table-header-text">
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Field
              </th>

              {showBefore && (
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Before
                </th>
              )}

              {showAfter && (
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  After
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="bg-theme-table-row px-4 py-6 text-center text-theme-text-muted"
                >
                  No fields changed.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr
                  key={row.key}
                  className="bg-theme-table-row even:bg-theme-table-row-alt [&:last-child>td]:border-b-0"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap border-b border-theme-table-border px-4 py-2.5 text-xs font-medium text-theme-text-muted"
                  >
                    {formatFieldLabel(row.key)}
                  </th>

                  {showBefore && (
                    <td
                      className={cn(
                        "border-b border-theme-table-border px-4 py-2.5",
                        isComparison
                          ? BEFORE_TONE[row.kind]
                          : "text-theme-text",
                      )}
                    >
                      <AuditLogValue field={row.key} value={row.before} />
                    </td>
                  )}

                  {showAfter && (
                    <td
                      className={cn(
                        "border-b border-theme-table-border px-4 py-2.5",
                        isComparison ? AFTER_TONE[row.kind] : "text-theme-text",
                      )}
                    >
                      <AuditLogValue field={row.key} value={row.after} />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
