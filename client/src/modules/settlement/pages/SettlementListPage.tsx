import { useMemo, useState } from "react";

import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import { SettlementDetailsModal } from "../components/SettlementDetailsModal";
import { SettlementFilters } from "../components/SettlementFilters";
import { SettlementStatusActionModal } from "../components/SettlementStatusActionModal";
import type { SettlementActionMode } from "../components/SettlementActions";
import { SettlementSummaryCards } from "../components/SettlementSummaryCards";
import { SettlementTable } from "../components/SettlementTable";
import { getSettlementColumns } from "../configs/settlement.columns";
import { useSettlementSummary } from "../hooks/useSettlementSummary";
import { useSettlements } from "../hooks/useSettlements";
import type { ISettlement } from "../types/settlement.types";
import { DEFAULT_SETTLEMENT_FILTERS } from "../configs/settlement.filters";
import {
  toSettlementQueryParams,
  toSettlementSummaryParams,
} from "../utils/settlement.filters";

import { SettlementFormModal } from "../components/AddSettlementModal";
import { settlementApi } from "../api/settlement.api";
import { createSettlementIdempotencyKey } from "../utils/settlement.idempotency";

export const SettlementListPage = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const [filters, setFilters] = useState(DEFAULT_SETTLEMENT_FILTERS);

  const [editingSettlement, setEditingSettlement] =
    useState<ISettlement | null>(null);

  const [viewingSettlement, setViewingSettlement] =
    useState<ISettlement | null>(null);

  const [statusAction, setStatusAction] = useState<{
    settlement: ISettlement;
    mode: SettlementActionMode;
  } | null>(null);

  const queryParams = useMemo(
    () => toSettlementQueryParams(filters, page, search),
    [filters, page, search],
  );

  const summaryParams = useMemo(
    () => toSettlementSummaryParams(filters),
    [filters],
  );

  const query = useSettlements(queryParams);
  const summaryQuery = useSettlementSummary(summaryParams);

  const handleApplyFilters = (nextFilters: typeof filters) => {
    setFilters(nextFilters);
    handlePage(1);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_SETTLEMENT_FILTERS);
    handlePage(1);
  };

  const columns = getSettlementColumns({
    onEdit: setEditingSettlement,
    onView: setViewingSettlement,
    onStatusAction: (settlement, mode) => {
      if (mode === "new-attempt") {
        settlementApi
          .createNewAttempt(settlement.id, {
            idempotencyKey: createSettlementIdempotencyKey(
              `new-attempt:${settlement.id}`,
            ),
          })
          .then(() => {
            // এখানে আপনার existing invalidateSettlementQueries logic রাখবেন
          })
          .catch(() => {
            // আপনার existing error toast/handler ব্যবহার করবেন
          });

        return;
      }

      setStatusAction({ settlement, mode });
    },
  });

  return (
    <div className="space-y-5">
      <SettlementFilters
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      <SettlementSummaryCards summary={summaryQuery.data?.data} />

      <SettlementTable
        columns={columns}
        data={query.data?.data ?? []}
        meta={query.data?.meta}
        isPending={query.isPending}
        isError={query.isError}
        refetch={() => void query.refetch()}
        search={search}
        onSearch={handleSearch}
        onPageChange={handlePage}
      />

      <SettlementFormModal
        isOpen={Boolean(editingSettlement)}
        onClose={() => setEditingSettlement(null)}
        settlement={editingSettlement}
      />

      <SettlementDetailsModal
        settlement={viewingSettlement}
        onClose={() => setViewingSettlement(null)}
      />

      <SettlementStatusActionModal
        settlement={statusAction?.settlement ?? null}
        mode={statusAction?.mode ?? null}
        onClose={() => setStatusAction(null)}
      />
    </div>
  );
};
