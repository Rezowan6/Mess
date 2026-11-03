import type { TableColumn } from "@/shared/components/ui/Table";

import { Eye } from "lucide-react";

import { AuditLogActionBadge } from "../components/AuditLogActionBadge";
import { AuditLogEntityBadge } from "../components/AuditLogEntityBadge";
import { formatDateTime } from "@/shared/utils/time";
import type { IAuditLogRecord } from "../types/auditLog.types";

export const useAuditLogColumns = (
  onSelect: (record: IAuditLogRecord) => void,
): TableColumn<IAuditLogRecord>[] => {
  return [
    {
      key: "actor",
      title: "Actor",
      render: (record) => (
        <div className="flex min-w-40 flex-col gap-1">
          <span className="font-semibold text-theme-text">
            {record.actor?.name ??
              (record.actorId ? `Actor #${record.actorId}` : "System")}
          </span>

          {record.actor?.email && (
            <span className="text-xs text-theme-text-muted">
              {record.actor.email}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "action",
      title: "Action",
      render: (record) => <AuditLogActionBadge action={record.action} />,
    },
    {
      key: "entityType",
      title: "Entity",
      render: (record) => (
        <AuditLogEntityBadge entityType={record.entityType} />
      ),
    },
    {
      key: "entityId",
      title: "Entity ID",
      render: (record) => (
        <span className="font-mono text-xs text-theme-text-secondary">
          #{record.entityId}
        </span>
      ),
    },
    {
      key: "createdAt",
      title: "Created",
      render: (record) => (
        <span className="whitespace-nowrap text-sm text-theme-text-secondary">
          {formatDateTime(record.createdAt)}
        </span>
      ),
    },
    {
      key: "requestId",
      title: "Request ID",
      className: "max-w-36",
      hideOnMobile: true,
      render: (record) => (
        <span
          title={record.requestId ?? undefined}
          className="block max-w-36 truncate font-mono text-xs text-theme-text-muted"
        >
          {record.requestId ?? "—"}
        </span>
      ),
    },
    {
      key: "details",
      title: "Details",
      align: "center",
      render: (record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(record);
          }}
          aria-label={`View audit log ${record.id}`}
          title="View details"
          className="inline-flex h-9 w-9 items-center justify-center rounded-theme-md border border-theme-border bg-theme-surface text-theme-text-muted transition hover:border-theme-primary/30 hover:bg-theme-primary/10 hover:text-theme-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40"
        >
          <Eye size={16} />
        </button>
      ),
    },
  ];
};
