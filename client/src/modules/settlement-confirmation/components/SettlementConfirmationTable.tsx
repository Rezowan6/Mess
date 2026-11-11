import { Pagination } from "@/shared/components/ui/Pagination";
import { Table } from "@/shared/components/ui/Table";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import {
  SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
  SETTLEMENT_CONFIRMATION_MESSAGES,
} from "../configs/settlementConfirmation.config";
import { getSettlementConfirmationColumns } from "../configs/settlementConfirmation.columns";
import { useMySettlementConfirmations } from "../hooks/useMySettlementConfirmations";
import type { ISettlementConfirmationRecord } from "../types/settlementConfirmation.types";

interface Props {
  onViewHistory: (settlementId: string) => void;
}

export const SettlementConfirmationTable = ({ onViewHistory }: Props) => {
  const { page, handlePage } = useTableSearchParams();
  const query = useMySettlementConfirmations({
    page,
    limit: SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
    sortOrder: "DESC",
  });

  const columns = getSettlementConfirmationColumns({ onViewHistory });

  return (
    <div className="space-y-4">
      <Table<ISettlementConfirmationRecord>
        columns={columns}
        data={query.data?.data ?? []}
        loading={query.isPending}
        error={query.isError}
        refetch={() => void query.refetch()}
        message={SETTLEMENT_CONFIRMATION_MESSAGES.myHistory}
        stickyHeader
      />

      {query.data?.meta && query.data.meta.totalPages > 1 && (
        <Pagination
          page={query.data.meta.page}
          totalPages={query.data.meta.totalPages}
          onChange={handlePage}
        />
      )}
    </div>
  );
};
