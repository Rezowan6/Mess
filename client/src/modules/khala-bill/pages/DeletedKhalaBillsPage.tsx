import { useMemo } from "react";
import { Table } from "@/shared/components/ui/Table";
import { KHALA_BILL_MESSAGES } from "../configs/khalaBill.messages";
import { useDeletedKhalaBillsColumns } from "../configs/deletedKhalaBills.columns";
import { useDeletedKhalaBills } from "../hooks/useDeletedKhalaBills";

export const DeletedKhalaBillsPage = () => {
  const { data, isPending, isError, refetch } = useDeletedKhalaBills();
  const columns = useDeletedKhalaBillsColumns();
  const deletedBills = useMemo(
    () => (data?.data ?? []).filter((bill) => Boolean(bill.deletedAt)),
    [data],
  );

  return (
    <Table
      columns={columns}
      data={deletedBills}
      loading={isPending}
      error={isError}
      message={KHALA_BILL_MESSAGES.deleted}
      refetch={refetch}
    />
  );
};
