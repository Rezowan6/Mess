import { DataTableSkeleton } from "@/shared/components/feedback/DataTableSkeleton";
import { FinancialSummarySkeleton } from "@/shared/components/feedback/FinancialSummarySkeleton";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import type { TableSkeletonColumn } from "@/shared/components/feedback/TableSkeleton";

const SETTLEMENT_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "member", title: "Member", skeleton: "h-4 w-32" },
  { key: "amount", title: "Amount", skeleton: "h-4 w-20" },
  { key: "payer", title: "Payer", skeleton: "h-4 w-28" },
  { key: "payee", title: "Payee", skeleton: "h-4 w-28" },
  { key: "status", title: "Status", skeleton: "h-6 w-20 rounded-full" },
  { key: "date", title: "Date", skeleton: "h-4 w-24" },
];

export const SettlementContentSkeleton = () => (
  <div aria-busy="true" className="space-y-5">
    <div className="flex flex-wrap gap-3">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-40 rounded-theme-md" />
      ))}
    </div>
    <FinancialSummarySkeleton cells={4} />
    <DataTableSkeleton columns={SETTLEMENT_SKELETON_COLUMNS} rows={5} />
  </div>
);
