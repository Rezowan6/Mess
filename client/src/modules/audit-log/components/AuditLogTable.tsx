import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { Pagination } from "@/shared/components/ui/Pagination";
import { Table } from "@/shared/components/ui/Table";

import type { IAuditLogRecord } from "../types/auditLog.types";
import { useAuditLogColumns } from "../configs/auditLog.columns";

interface AuditLogTableProps {
  records: IAuditLogRecord[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSelect: (record: IAuditLogRecord) => void;
}

export const AuditLogTable = ({
  records,
  page,
  totalPages,
  onPageChange,
  onSelect,
}: AuditLogTableProps) => {
  const columns = useAuditLogColumns(onSelect);

  if (!records.length) {
    return (
      <EmptyState
        title="No audit logs found"
        description="There are no audit records matching the selected filters. Try changing your filters."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Table<IAuditLogRecord>
        columns={columns}
        data={records}
        rowKey="id"
        stickyHeader
        striped
      />

      {totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-theme-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-theme-text-muted">
            Page <span className="font-semibold text-theme-text">{page}</span>{" "}
            of{" "}
            <span className="font-semibold text-theme-text">{totalPages}</span>
          </p>

          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};
