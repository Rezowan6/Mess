import { DataTableSkeleton } from "@/shared/components/feedback/DataTableSkeleton";
import { DEPOSIT_MEMBER_SUMMARY_SKELETON_COLUMNS } from "../configs/deposit.skeleton.columns";

export const DepositTableSkeleton = () => {
  return (
    <DataTableSkeleton
      columns={DEPOSIT_MEMBER_SUMMARY_SKELETON_COLUMNS}
      rows={5}
    />
  );
};
