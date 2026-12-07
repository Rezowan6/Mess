import {
  TableSkeleton,
  type TableSkeletonColumn,
} from "@/shared/components/feedback/TableSkeleton";

const SUBSCRIPTION_TABLE_SKELETON_COLUMNS: TableSkeletonColumn[] = [
  { key: "plan", title: "Plan", skeleton: "h-4 w-24" },
  { key: "status", title: "Status", skeleton: "h-4 w-16" },
  { key: "amount", title: "Amount", skeleton: "h-4 w-16" },
  { key: "startDate", title: "Start Date", skeleton: "h-4 w-24" },
  {
    key: "endDate",
    title: "End Date",
    skeleton: "h-4 w-24",
    hideOnMobile: true,
  },
  {
    key: "actions",
    title: "Action",
    skeleton: ["h-9 w-9 rounded-theme-lg", "h-9 w-9 rounded-theme-lg"],
  },
];

export const SubscriptionTableSkeleton = () => (
  <TableSkeleton columns={SUBSCRIPTION_TABLE_SKELETON_COLUMNS} rows={5} />
);
