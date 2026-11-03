import { Activity } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { formatStatusLabel } from "@/shared/utils/status.utils";
import { formatDateTime } from "@/shared/utils/time";

import {
  getAuditActionVariant,
  getAuditActionVerb,
} from "../../configs/auditLog.display";
import type { IAuditLogRecord } from "../../types/auditLog.types";

interface Props {
  record: IAuditLogRecord;
}

export const AuditLogHeader = ({ record }: Props) => (
  <header className="flex flex-col gap-4 rounded-theme-lg border border-theme-border bg-theme-surface-hover p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-theme-lg bg-theme-info-soft text-theme-brand animate-pulse"
      >
        <Activity size={22} />
      </span>

      <div className="min-w-0">
        <h3 className="wrap-break-word text-base font-bold text-theme-text sm:text-lg">
          {formatStatusLabel(record.action)}
        </h3>

        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-theme-text-muted">
          <code className="font-mono">{record.action}</code>
          <span aria-hidden="true">·</span>
          <time dateTime={record.createdAt}>
            {formatDateTime(record.createdAt)}
          </time>
        </p>
      </div>
    </div>

    <Badge size="sm" variant={getAuditActionVariant(record.action)}>
      {formatStatusLabel(getAuditActionVerb(record.action))}
    </Badge>
  </header>
);
