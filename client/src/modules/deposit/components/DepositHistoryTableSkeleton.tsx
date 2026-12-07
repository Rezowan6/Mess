import { MemberHeaderSkeleton } from "@/shared/components/feedback/MemberHeaderSkeleton";
import { TableSkeleton } from "@/shared/components/feedback/TableSkeleton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";
import {
  DEPOSIT_ACTION_SKELETON_COLUMN,
  DEPOSIT_HISTORY_SKELETON_COLUMNS,
} from "../configs/deposit.skeleton.columns";

export const DepositHistoryTableSkeleton = () => {
  const { can } = useRBAC();
  const columns =
    can(PERMISSIONS.DEPOSIT_UPDATE) || can(PERMISSIONS.DEPOSIT_DELETE)
      ? [...DEPOSIT_HISTORY_SKELETON_COLUMNS, DEPOSIT_ACTION_SKELETON_COLUMN]
      : DEPOSIT_HISTORY_SKELETON_COLUMNS;

  return (
    <>
      {/* Header */}
      <MemberHeaderSkeleton
        subtitle="Deposit History"
        rightLabel="Total Deposit"
      />

      {/* Table */}
      <TableSkeleton columns={columns} rows={5} />
    </>
  );
};
