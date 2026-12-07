import { DepositTableSkeleton } from "@/modules/deposit/components/DepositTableSkeleton";
import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";
import { KHALA_BILL_MESSAGES } from "../configs/khalaBill.messages";
import { useKhalaBillsColumns } from "../configs/khalaBills.columns";
import { useKhalaBills } from "../hooks/useKhalaBills";

const PAGE_LIMIT = 10;
const SEARCH_PLACEHOLDERS = ["member name", "email"];

export const KhalaBillTable = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();
  const { data, isPending, isFetching, isError, refetch } = useKhalaBills({ page, limit: PAGE_LIMIT, search });
  const columns = useKhalaBillsColumns();
  const total = data?.data.reduce((sum, bill) => sum + Number(bill.amount), 0) ?? 0;

  return (
    <DataTableSection
      columns={columns}
      data={data?.data ?? []}
      meta={data?.meta}
      isPending={isPending}
      isFetching={isFetching}
      isError={isError}
      refetch={refetch}
      skeleton={<DepositTableSkeleton />}
      message={KHALA_BILL_MESSAGES}
      search={search}
      onSearch={handleSearch}
      onPageChange={handlePage}
      placeholderTexts={SEARCH_PLACEHOLDERS}
      summary={{ label: "Total Khala Bill", amount: total, prefix: "৳ " }}
    />
  );
};
