import type { TableColumn } from "@/shared/components/ui/Table";

import { AuditLogActionBadge } from "../components/AuditLogActionBadge";
import { AuditLogEntityBadge } from "../components/AuditLogEntityBadge";

import type { IAuditLogRecord } from "../types/auditLog.types";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

export const useAuditLogColumns = (
  onSelect: (record: IAuditLogRecord) => void,
): TableColumn<IAuditLogRecord>[] => {
  return [
    {
      key: "actor",
      title: "Actor",
      render: (record) => (
        <span
          onClick={(event) => {
            event.stopPropagation();
            onSelect(record);
          }}
          aria-label={`View audit log ${record.id}`}
        >
          <MemberAvatar
            name={record.actor?.name!}
            avatar={record.actor?.avatar}
          />
        </span>
      ),
    },
    {
      key: "action",
      title: "Action",
      align: "center",
      render: (record) => <AuditLogActionBadge action={record.action} />,
    },
    {
      key: "entityType",
      title: "Entity",
      align: "center",
      render: (record) => (
        <AuditLogEntityBadge entityType={record.entityType} />
      ),
    },
    {
      key: "entityId",
      title: "Entity ID",
      align: "right",
      render: (record) => (
        <span className="font-mono text-xs text-theme-text-secondary">
          #{record.entityId}
        </span>
      ),
    },
    {
      key: "createdAt",
      title: "Created",
      align: "center",
      render: (record) => <DateTimeCell date={record.createdAt} />,
    },
    {
      key: "requestId",
      title: "Request ID",
      className: "max-w-36",
      align: "right",
      render: (record) => (
        <span
          title={record.requestId ?? undefined}
          className="block max-w-36 truncate font-mono text-xs text-theme-text-muted"
        >
          {record.requestId ?? "—"}
        </span>
      ),
    },
  ];
};
