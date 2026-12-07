import { useEffect, useMemo } from "react";

import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import type { IMealEntry } from "@/modules/meal-entry/types/mealEntry.types";
import { useMonthlyMealHistoryColumns } from "../configs/monthlyMealHistory.columns";
import { MONTHLY_MEAL_HISTORY_MESSAGES } from "../configs/monthlyMealHistory.messages";
import { MyMealHistorySkeleton } from "./skeleton/MyMealHistorySkeleton";

interface Props {
  meals: IMealEntry[];
  totalMeal: number;
  isPending: boolean;
  isFetching: boolean;
}

const PAGE_LIMIT = 10;

export const MonthlyMealHistoryTable = ({
  meals,
  totalMeal,
  isPending,
  isFetching,
}: Props) => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const columns = useMonthlyMealHistoryColumns();

  const filteredMeals = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return meals;

    return meals.filter((meal) => {
      const date = String(meal.date ?? "").toLowerCase();

      return date.includes(normalizedSearch);
    });
  }, [meals, search]);

  const totalPages = Math.ceil(filteredMeals.length / PAGE_LIMIT);
  const currentPage = Math.min(page, Math.max(totalPages, 1));

  useEffect(() => {
    if (page !== currentPage) {
      handlePage(currentPage);
    }
  }, [currentPage, handlePage, page]);

  const paginatedMeals = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_LIMIT;

    return filteredMeals.slice(startIndex, startIndex + PAGE_LIMIT);
  }, [currentPage, filteredMeals]);

  const meta =
    filteredMeals.length > 0
      ? {
          page: currentPage,
          limit: PAGE_LIMIT,
          total: filteredMeals.length,
          totalPages,
        }
      : undefined;

  return (
    <DataTableSection
      columns={columns}
      data={paginatedMeals}
      meta={meta}
      isPending={isPending}
      isFetching={isFetching}
      isError={false}
      refetch={() => {}}
      message={MONTHLY_MEAL_HISTORY_MESSAGES}
      skeleton={<MyMealHistorySkeleton />}
      search={search}
      searchPlaceholder="date"
      onSearch={handleSearch}
      onPageChange={handlePage}
      summary={{
        label: "Total Meal",
        amount: totalMeal,
        prefix: "",
        className: "text-success",
      }}
    />
  );
};
