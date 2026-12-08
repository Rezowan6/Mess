import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";
import { filterBySearch } from "@/shared/utils/search.utils";
import { MealEntryTableSkeleton } from "../components/skeleton/MealEntryTableSkeleton";
import { MEAL_ENTRY_MESSAGES } from "../configs/meal.entries.message";
import { useMembersMealSummaryColumns } from "../configs/members.meal.summary.columns";
import { useMembersMealSummary } from "../hooks/useMembersMealSummary";

const SEARCH_PLACEHOLDERS = ["member name", "email"];

export const MembersMealSummaryPage = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const { data, isPending, isFetchingInBackground, isError, refetch } =
    useMembersMealSummary({
      page,
      limit: 10,
      search,
    });
  const columns = useMembersMealSummaryColumns();

  const membersMeals = filterBySearch(data?.data ?? [], search, (meal) => [
    meal.user?.name,
    meal.user?.email,
  ]);

  const meta = data?.meta;

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={handleSearch}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        debounce={false}
      />

      <div
        className="min-h-[30em]"
        aria-busy={isFetchingInBackground && !isPending}
      >
        {isPending && membersMeals.length === 0 ? (
          <MealEntryTableSkeleton />
        ) : (
          <Table
            columns={columns}
            data={membersMeals}
            error={isError}
            updating={isFetchingInBackground && !isPending}
            message={MEAL_ENTRY_MESSAGES}
            refetch={refetch}
          />
        )}
      </div>

      <div className="flex min-h-12 items-center justify-center">
        {meta && !isFetchingInBackground && (
          <Pagination
            page={page}
            totalPages={meta.totalPages}
            onChange={handlePage}
          />
        )}
      </div>
    </div>
  );
};
