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
  <header className="flex flex-col gap-4 rounded-theme-lg border border-theme-border bg-theme-surface-hover p-5 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <p className="text-xs font-medium text-theme-text-muted">Audit event</p>

      <p className="mt-1 wrap-break-word text-2xl font-bold tracking-tight text-theme-text">
        {formatStatusLabel(record.action)}
      </p>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-theme-text-muted">
        <span>
          {formatStatusLabel(record.entityType)} #{record.entityId}
        </span>
        <span aria-hidden="true">·</span>
        <time dateTime={record.createdAt}>
          {formatDateTime(record.createdAt)}
        </time>
      </p>

      <code className="mt-1 block break-all font-mono text-xs text-theme-text-muted">
        {record.action}
      </code>
    </div>

    <Badge
      className="self-end sm:self-start"
      size="sm"
      variant={getAuditActionVariant(record.action)}
    >
      {formatStatusLabel(getAuditActionVerb(record.action))}
    </Badge>
  </header>
);
