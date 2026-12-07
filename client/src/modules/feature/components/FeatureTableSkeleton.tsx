import {
  TableSkeleton,
  type TableSkeletonColumn,
} from "@/shared/components/feedback/TableSkeleton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const FeatureTableSkeleton = () => {
  const { can } = useRBAC();
  const canUpdate = can(PERMISSIONS.FEATURE_UPDATE);
  const canDelete = can(PERMISSIONS.FEATURE_DELETE);
  const columns: TableSkeletonColumn[] = [
    { key: "name", title: "Feature Name", skeleton: "h-4 w-36" },
    { key: "slug", title: "Slug", skeleton: "h-4 w-24" },
    {
      key: "description",
      title: "Description",
      skeleton: "h-4 w-40",
      hideOnMobile: true,
    },
    { key: "status", title: "Status", skeleton: "h-6 w-16 rounded-full" },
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
