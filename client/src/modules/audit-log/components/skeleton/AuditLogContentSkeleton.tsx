import { DataTableSkeleton } from "@/shared/components/feedback/DataTableSkeleton";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import type { TableSkeletonColumn } from "@/shared/components/feedback/TableSkeleton";

const AUDIT_LOG_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "actor", title: "Actor", skeleton: "h-4 w-32" },
  { key: "action", title: "Action", skeleton: "h-4 w-24" },
  { key: "resource", title: "Resource", skeleton: "h-4 w-32" },
  { key: "date", title: "Date", skeleton: "h-4 w-28" },
  { key: "details", title: "Details", skeleton: "h-8 w-20" },
];

export const AuditLogContentSkeleton = () => (
  <div
    aria-busy="true"
    aria-label="Loading audit logs"
    className="space-y-4"
  >
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full rounded-theme-md" />
      ))}
    </div>
    <DataTableSkeleton columns={AUDIT_LOG_SKELETON_COLUMNS} rows={8} />
  </div>
);
