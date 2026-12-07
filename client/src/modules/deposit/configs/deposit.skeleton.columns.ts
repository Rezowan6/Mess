import type { TableSkeletonColumn } from "@/shared/components/feedback/TableSkeleton";

export const DEPOSIT_MEMBER_SUMMARY_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "member", title: "Member", skeleton: "h-10 w-36" },
  { key: "amount", title: "Total Amount", skeleton: "h-4 w-24" },
];

export const DEPOSIT_HISTORY_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "sl", title: "#", skeleton: "h-4 w-8" },
  { key: "created", title: "Created", skeleton: "h-4 w-32" },
  { key: "amount", title: "Amount", skeleton: "h-4 w-20" },
  {
    key: "paymentMethod",
    title: "Payment Method",
    skeleton: "h-7 w-24 rounded-full",
  },
  { key: "note", title: "Note", skeleton: "h-4 w-40" },
];

export const DEPOSIT_ACTION_SKELETON_COLUMN: TableSkeletonColumn = {
  key: "actions",
  title: "Actions",
  skeleton: ["h-9 w-20 rounded-theme-lg", "h-9 w-20 rounded-theme-lg"],
};
