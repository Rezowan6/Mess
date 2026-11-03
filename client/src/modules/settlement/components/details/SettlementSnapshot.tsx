import { Braces, ChevronDown, Copy } from "lucide-react";
import { useMemo } from "react";

import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { formatStatusLabel } from "@/shared/utils/status.utils";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlement } from "../../types/settlement.types";

// One stable object, so useMemo does not run again on every render when there is no snapshot
const EMPTY_SNAPSHOT: Record<string, unknown> = {};

interface Props {
  settlement: ISettlement;
}

export const SettlementSnapshot = ({ settlement }: Props) => {
  const snapshot = settlement.calculationSnapshot ?? EMPTY_SNAPSHOT;

  const json = useMemo(() => JSON.stringify(snapshot, null, 2), [snapshot]);

  if (Object.keys(snapshot).length === 0) return null;

  const source = typeof snapshot.source === "string" ? snapshot.source : null;
  const calculatedAt =
    typeof snapshot.calculatedAt === "string" ? snapshot.calculatedAt : null;

  return (
    <details className="group rounded-theme-lg border border-theme-border bg-theme-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-theme-text [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Braces
            size={16}
            aria-hidden="true"
            className="text-theme-text-muted"
          />
          Calculation snapshot
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className="text-theme-text-muted transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="space-y-3 border-t border-theme-border p-4">
        <p className="text-xs leading-5 text-theme-text-muted">
          The monthly calculation as it was when this settlement was created. It
          does not change when the calculation changes later.
        </p>

        {(source || calculatedAt) && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-theme-text-muted">
            {source && <span>Source: {formatStatusLabel(source)}</span>}
            {calculatedAt && (
              <span>Calculated: {formatDateTime(calculatedAt)}</span>
            )}
          </p>
        )}

        <div className="flex justify-end">
          <CopyBadge
            value={json}
            label="Copy snapshot as JSON"
            leftIcon={<Copy />}
          >
            Copy JSON
          </CopyBadge>
        </div>

        <pre className="max-h-64 overflow-auto whitespace-pre-wrap wrap-break-word rounded-theme-md bg-theme-surface-hover p-3 text-xs leading-5 text-theme-text">
          {json}
        </pre>
      </div>
    </details>
  );
};
