import { DataTableSkeleton } from "./DataTableSkeleton";
import type { TableSkeletonColumn } from "./TableSkeleton";

const BILL_TABLE_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "member", title: "Member", skeleton: "h-4 w-32" },
  { key: "amount", title: "Amount", skeleton: "h-4 w-20" },
  { key: "status", title: "Status", skeleton: "h-6 w-20 rounded-full" },
];

export const BillTableSkeleton = () => (
  <DataTableSkeleton columns={BILL_TABLE_SKELETON_COLUMNS} rows={5} />
);
