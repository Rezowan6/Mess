import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";
import { Button } from "@/shared/components/ui/Button";
import { SummaryStat } from "@/shared/components/ui/SummaryStat";

import { AddRicePaymentModal } from "@/modules/rice-payment/components/AddRicePaymentModal";
import { PayAllRiceDueModal } from "@/modules/rice-payment/components/PayAllRiceDueModal";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { filterBySearch } from "@/shared/utils/search.utils";
import { Wallet } from "lucide-react";

import { RICE_MESSAGES } from "../configs/rice.message";
import { useRiceSummaryColumns } from "../configs/rice.summary.columns";
import { useRiceSummaryTable } from "../hooks/useRiceSummaryTable";
import { AddRiceModal } from "./AddRiceModal";
import { RiceTableSkeleton } from "./skeleton/RiceTableSkeleton";

const SEARCH_PLACEHOLDERS = [
  "supplier name",
  "phone number",
  "status",
  "type",
  "date",
];

export const RiceSummaryTable = () => {
  const { can } = useRBAC();
  const canManage = can(PERMISSIONS.EXPENSE_CREATE);

  const {
    rice,
    meta,
    page,
    isPending,
    isFetchingInBackground,
    isError,
    refetch,
    search,
    handleSearch,
    handlePage,

    payingRice,
    openPayModal,
    closePayModal,

    editingRice,
    openEditModal,
    closeEditModal,

    isPayAllOpen,
    openPayAll,
    closePayAll,
    dueSummary,
  } = useRiceSummaryTable();

  const columns = useRiceSummaryColumns({
    onPay: openPayModal,
    onEdit: openEditModal,
  });

  const hasDue = dueSummary.dueCount > 0;
  const visibleRice = filterBySearch(rice, search, (item) => [
    item.supplierName,
    item.supplierPhone,
    item.paymentStatus,
    item.purchaseType,
    item.purchaseDate,
  ]);

  // Pay All only when:
  // 1. User has permission
  // 2. No active search
  // 3. There is due amount
  const showPayAll = canManage && search === "" && hasDue;

  return (
    <div className="space-y-4">
      {/* Search is always rendered → focus never lost */}
      <SearchInput
        value={search}
        onChange={handleSearch}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        debounce={false}
      />

      <div className="flex flex-wrap items-stretch gap-3">
        <SummaryStat
          label="Total Rice Cost"
          amount={dueSummary.totalAmount}
          tone="info"
          className="grow sm:grow-0"
        />

        <SummaryStat
          label="Total Paid"
          amount={dueSummary.totalPaid}
          tone="success"
          className="grow sm:grow-0"
        />

        <SummaryStat
          label="Total Due"
          amount={dueSummary.totalDue}
          tone={hasDue ? "error" : "success"}
          className="grow"
          hint={
            hasDue && (
              <>
                · {dueSummary.dueCount}{" "}
                {dueSummary.dueCount === 1 ? "purchase" : "purchases"}
              </>
            )
          }
          action={
            showPayAll ? (
              <Button
                type="button"
                variant="pay"
                leftIcon={<Wallet />}
                onClick={openPayAll}
                className="w-full sm:w-fit"
              >
                Pay All Due
              </Button>
            ) : null
          }
        />
      </div>

      {/* Table + Pagination */}
      <div
        className="min-h-[30em]"
        aria-busy={isFetchingInBackground && !isPending}
      >
        {isPending && visibleRice.length === 0 ? (
          <RiceTableSkeleton />
        ) : (
          <Table
            columns={columns}
            data={visibleRice}
            error={isError}
            updating={isFetchingInBackground && !isPending}
            message={RICE_MESSAGES}
            refetch={refetch}
          />
        )}
      </div>
      <div className="flex min-h-12 items-center justify-center">
        {meta && meta.totalPages > 1 && !isFetchingInBackground && (
          <Pagination
            page={page}
            totalPages={meta.totalPages}
            onChange={handlePage}
          />
        )}
      </div>

      {/* Modals */}
      <AddRicePaymentModal
        isOpen={payingRice !== null}
        onClose={closePayModal}
        rice={payingRice}
      />

      <AddRiceModal
        isOpen={editingRice !== null}
        onClose={closeEditModal}
        rice={editingRice ?? undefined}
      />

      <PayAllRiceDueModal
        isOpen={isPayAllOpen}
        onClose={closePayAll}
        totalDue={dueSummary.totalDue}
        dueCount={dueSummary.dueCount}
      />
    </div>
  );
};
