import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import { filterBySearch } from "@/shared/utils/search.utils";

import { usePartyExpenseColumns } from "../../configs/partyExpense.columns";
import { PARTY_EXPENSE_MESSAGES } from "../../configs/partyExpense.messages";
import { usePartyExpenseTable } from "../../hooks/usePartyExpenseTable";
import { AddPartyExpenseModal } from "../modla/AddPartyExpenseModal";
import { PartyExpenseTableSkeleton } from "../skeleton/PartyExpenseTableSkeleton";

const SEARCH_PLACEHOLDERS = ["description", "date"];

export const PartyExpenseTable = () => {
  const {
    partyExpenses,
    isPending,
    isFetchingInBackground,
    isError,
    refetch,
    search,
    selectedPartyExpense,
    isEditOpen,
    handleSearch,
    handleEdit,
    handleCloseEdit,
  } = usePartyExpenseTable();

  const columns = usePartyExpenseColumns(handleEdit);
  const visibleExpenses = filterBySearch(
    partyExpenses,
    search,
    (expense) => [
      expense.description,
      expense.date,
      ...expense.members.map((member) => member.member.name),
    ],
  );

  // future server side pagination, for now we are fetching all the data and calculating total expense
  const totalPartyExpense =
    visibleExpenses.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <DataTableSection
      columns={columns}
      data={visibleExpenses}
      isPending={isPending}
      isFetching={isFetchingInBackground}
      isError={isError}
      refetch={refetch}
      skeleton={<PartyExpenseTableSkeleton />}
      message={PARTY_EXPENSE_MESSAGES}
      search={search}
      onSearch={handleSearch}
      searchDebounce={false}
      placeholderTexts={SEARCH_PLACEHOLDERS}
      summary={{
        label: "Total Expense",
        amount: Number(totalPartyExpense),
        prefix: "৳ ",
        className: "text-error",
      }}
    >
      <AddPartyExpenseModal
        isOpen={isEditOpen}
        onClose={handleCloseEdit}
        partyExpense={selectedPartyExpense ?? undefined}
      />
    </DataTableSection>
  );
};
