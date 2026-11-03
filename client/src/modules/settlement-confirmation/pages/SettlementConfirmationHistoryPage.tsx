import { useParams } from "react-router-dom";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Pagination } from "@/shared/components/ui/Pagination";
import { Table } from "@/shared/components/ui/Table";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import {
  SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
  SETTLEMENT_CONFIRMATION_MESSAGES,
} from "../configs/settlementConfirmation.config";
import { settlementConfirmationHistoryColumns } from "../configs/settlementConfirmation.history.columns";
import { useSettlementConfirmationHistory } from "../hooks/useSettlementConfirmationHistory";

export const SettlementConfirmationHistoryPage = () => {
  const { settlementId } = useParams<{ settlementId: string }>();

  const { page, handlePage } = useTableSearchParams();

  const query = useSettlementConfirmationHistory(
    settlementId,
    {
      page,
      limit: SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
      sortOrder: "DESC",
    },
    Boolean(settlementId),
  );

  const records = query.data?.data ?? [];
  const pagination = query.data?.meta;

  if (!settlementId) {
    return (
      <EmptyState
        title="Settlement not found"
        description="A valid settlement ID is required to view confirmation history."
      />
    );
  }

  if (query.isPending) {
    return (
      <div className="flex justify-center py-12">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <ErrorState
        title={SETTLEMENT_CONFIRMATION_MESSAGES.history.error.title}
        description={SETTLEMENT_CONFIRMATION_MESSAGES.history.error.description}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <ManagementPage
      title={`Settlement #${settlementId} History`}
      description="View all confirmation activities, actions and status changes for this settlement."
    >
      <section className="space-y-4 rounded-theme-xl border border-theme-border bg-theme-card p-4 shadow-theme-sm sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-theme-text">
            Confirmation History
          </h2>
          <p className="mt-1 text-sm text-theme-text-muted">
            Track settlement confirmation activities and their current status.
          </p>
        </div>

        {records.length === 0 ? (
          <EmptyState
            title={SETTLEMENT_CONFIRMATION_MESSAGES.history.empty.title}
            description={
              SETTLEMENT_CONFIRMATION_MESSAGES.history.empty.description
            }
          />
        ) : (
          <>
            <Table
              columns={settlementConfirmationHistoryColumns}
              data={records}
              rowKey="id"
              stickyHeader
              striped
            />

            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-theme-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-theme-text-muted">
                  Page{" "}
                  <span className="font-semibold text-theme-text">
                    {pagination.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-theme-text">
                    {pagination.totalPages}
                  </span>
                </p>

                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onChange={handlePage}
                />
              </div>
            )}
          </>
        )}
      </section>
    </ManagementPage>
  );
};
