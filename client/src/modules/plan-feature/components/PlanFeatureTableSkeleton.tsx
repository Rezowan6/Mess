import {
  TableSkeleton,
  type TableSkeletonColumn,
} from "@/shared/components/feedback/TableSkeleton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const PlanFeatureTableSkeleton = () => {
  const { can } = useRBAC();
  const canUpdate = can(PERMISSIONS.PLAN_FEATURE_UPDATE);
  const canDelete = can(PERMISSIONS.PLAN_FEATURE_DELETE);

  const columns: TableSkeletonColumn[] = [
    { key: "planId", title: "Plan", skeleton: "h-8 w-32" },
    { key: "featureId", title: "Feature", skeleton: "h-8 w-32" },
    { key: "value", title: "Value", skeleton: "h-6 w-24 rounded-full" },
    {
      key: "createdAt",
      title: "Created At",
      skeleton: "h-4 w-24",
      hideOnMobile: true,
    },
  ];

  if (canUpdate || canDelete) {
    columns.push({
      key: "action",
      title: "Actions",
      skeleton: [
        ...(canUpdate ? ["h-8 w-8 rounded-theme-md"] : []),
        ...(canDelete ? ["h-8 w-8 rounded-theme-md"] : []),
      ],
    });
  }

  return <TableSkeleton columns={columns} rows={5} />;
};
