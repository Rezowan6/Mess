import { Button } from "@/shared/components/ui/Button/Button";
import { formatDateTime } from "@/shared/utils/time";

import { AuditLogActionBadge } from "./AuditLogActionBadge";
import { AuditLogEntityBadge } from "./AuditLogEntityBadge";
import type { IAuditLogRecord } from "../types/auditLog.types";

interface AuditLogTableProps {
  records: IAuditLogRecord[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSelect: (record: IAuditLogRecord) => void;
}

const getActorLabel = (record: IAuditLogRecord) => {
  if (record.actor?.name) {
    return record.actor.name;
  }

  if (record.actorId) {
    return `Actor #${record.actorId}`;
  }

  return "System";
};

export const AuditLogTable = ({
  records,
  page,
  totalPages,
  onPageChange,
  onSelect,
}: AuditLogTableProps) => {
  if (!records.length) {
    return (
      <div className="rounded-theme-xl border border-theme-border bg-theme-surface p-10 text-center">
        <p className="text-lg font-medium text-theme-text">No audit logs found</p>
        <p className="mt-2 text-sm text-theme-text-muted">
          There are no records matching the selected filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-theme-xl border border-theme-border">
        <table className="table table-zebra min-w-full">
          <thead>
            <tr>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Entity ID</th>
              <th>Created</th>
              <th>Request</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr
                key={record.id}
                className="cursor-pointer transition-colors hover:bg-theme-hover"
                onClick={() => onSelect(record)}
              >
                <td>
                  <div className="font-medium">{getActorLabel(record)}</div>
                  {record.actor?.email ? (
                    <div className="text-xs text-theme-text-muted">
                      {record.actor.email}
                    </div>
                  ) : null}
                </td>
                <td>
                  <AuditLogActionBadge action={record.action} />
                </td>
                <td>
                  <AuditLogEntityBadge entityType={record.entityType} />
                </td>
                <td className="font-mono text-xs">{record.entityId}</td>
                <td>{formatDateTime(record.createdAt)}</td>
                <td>{record.requestId ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-theme-text-muted">
          Page {page} of {totalPages}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
};
