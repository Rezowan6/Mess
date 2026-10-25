import { useMemo } from "react";
import { Table } from "@/shared/components/ui/Table";
import { KHALA_BILL_MESSAGES } from "../configs/khalaBill.messages";
import { useDeletedKhalaBillsColumns } from "../configs/deletedKhalaBills.columns";
import { useDeletedKhalaBills } from "../hooks/useDeletedKhalaBills";
export const DeletedKhalaBillsPage = () => {
  const { data, isPending, isError, refetch } = useDeletedKhalaBills();
  const deleted = useMemo(() => (data?.data ?? []).filter((bill) => Boolean(bill.deletedAt)), [data]);
  return <Table columns={useDeletedKhalaBillsColumns()} data={deleted} loading={isPending}
    error={isError} message={KHALA_BILL_MESSAGES.deleted} refetch={refetch} />;
};
