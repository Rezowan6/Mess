import { useLocation } from "react-router-dom";

import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";
import { filterBySearch } from "@/shared/utils/search.utils";

import { PARTY_EXPENSE_HISTORY_MESSAGES } from "../configs/partyExpense.messages";
import { partyExpenseHistoryColumns } from "../configs/partyExpenseHistory.columns";
import { usePartyExpenseMembers } from "../hooks/usePartyExpenseMembers";
import type { IPartyExpense } from "../types/partyExpense.types";

const SEARCH_PLACEHOLDERS = ["member name", "email"];

export const PartyExpenseHistoryPage = () => {
  const location = useLocation();
  const { search, handleSearch } = useTableSearchParams({
    resetPageOnMount: false,
    preserveLocationState: true,
  });
  const partyExpense = location.state as IPartyExpense | undefined;
  const {
    data,
    isInitialLoading,
    isFetchingInBackground,
    isError,
    refetch,
  } = usePartyExpenseMembers(partyExpense?.id, search);
  const columns = partyExpenseHistoryColumns();
  const members = filterBySearch(
    data?.data ?? [],
    search,
    (partyExpenseMember) => [
      partyExpenseMember.member.name,
      partyExpenseMember.member.email,
    ],
  );

  return (
    <div className="space-y-4">
      {partyExpense?.id && (
        <SearchInput
          value={search}
          onChange={handleSearch}
          placeholderTexts={SEARCH_PLACEHOLDERS}
          debounce={false}
        />
      )}

      <Table
        columns={columns}
        data={members}
        loading={Boolean(partyExpense?.id) && isInitialLoading}
        updating={isFetchingInBackground}
        error={isError}
        message={PARTY_EXPENSE_HISTORY_MESSAGES}
        refetch={refetch}
      />
    </div>
  );
};
