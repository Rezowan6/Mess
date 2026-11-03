import { Braces, ChevronDown, Copy } from "lucide-react";
import { useMemo } from "react";

import { CopyBadge } from "@/shared/components/ui/CopyBadge";

import { toSafeJson } from "../../utils/auditLog.redact";

type RawRecord = Record<string, unknown> | null | undefined;

interface Props {
  oldValues: RawRecord;
  newValues: RawRecord;
}

interface JsonBlockProps {
  title: string;
  json: string;
  hasData: boolean;
}

const JsonBlock = ({ title, json, hasData }: JsonBlockProps) => (
  <div className="min-w-0 space-y-2">
    <div className="flex items-center justify-between gap-2">
      <h4 className="text-xs font-semibold text-theme-text-muted">{title}</h4>

      {hasData && (
        <CopyBadge
          value={json}
          label={`Copy ${title} as JSON`}
          leftIcon={<Copy />}
        >
          Copy
        </CopyBadge>
      )}
    </div>

    <pre className="max-h-64 overflow-auto whitespace-pre-wrap wrap-break-word rounded-theme-md bg-theme-surface-hover p-3 text-xs leading-5 text-theme-text">
      {hasData ? json : "No data"}
    </pre>
  </div>
);

export const AuditLogRawJson = ({ oldValues, newValues }: Props) => {
  const oldJson = useMemo(() => toSafeJson(oldValues), [oldValues]);
  const newJson = useMemo(() => toSafeJson(newValues), [newValues]);

  return (
    <details className="group rounded-theme-lg border border-theme-border bg-theme-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-theme-text [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Braces
            size={16}
            className="text-theme-text-muted"
            aria-hidden="true"
          />
          Raw JSON
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className="text-theme-text-muted transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="grid gap-4 border-t border-theme-border p-4 lg:grid-cols-2">
        <JsonBlock
          title="Previous Values"
          json={oldJson}
          hasData={Boolean(oldValues && Object.keys(oldValues).length)}
        />

        <JsonBlock
          title="New Values"
          json={newJson}
          hasData={Boolean(newValues && Object.keys(newValues).length)}
        />
      </div>
    </details>
  );
};
