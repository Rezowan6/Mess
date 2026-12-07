import {
  TableSkeleton,
  type TableSkeletonColumn,
} from "@/shared/components/feedback/TableSkeleton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const PlanTableSkeleton = () => {
  const { can } = useRBAC();
  const actionSkeletons = [
    "h-8 w-8 rounded-theme-md",
    ...(can(PERMISSIONS.PLAN_UPDATE) ? ["h-8 w-8 rounded-theme-md"] : []),
    ...(can(PERMISSIONS.PLAN_DELETE) ? ["h-8 w-8 rounded-theme-md"] : []),
  ];

  const columns: TableSkeletonColumn[] = [
    { key: "name", title: "Plan Name", skeleton: "h-4 w-36" },
    { key: "slug", title: "Slug", skeleton: "h-4 w-24" },
    { key: "monthlyPrice", title: "Monthly Price", skeleton: "h-7 w-24" },
    {
      key: "yearlyPrice",
      title: "Yearly Price",
      skeleton: "h-7 w-24",
      hideOnMobile: true,
    },
    {
      key: "maxMembers",
      title: "Members",
      skeleton: "h-4 w-16",
      hideOnMobile: true,
    },
    {
      key: "durationDays",
      title: "Duration",
      skeleton: "h-4 w-20",
      hideOnMobile: true,
    },
    { key: "isActive", title: "Status", skeleton: "h-6 w-16 rounded-full" },
    { key: "actions", title: "Actions", skeleton: actionSkeletons },
  ];

  return <TableSkeleton columns={columns} rows={5} />;
};
