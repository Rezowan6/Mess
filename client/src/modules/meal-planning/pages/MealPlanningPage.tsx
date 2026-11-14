import { useState } from "react";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import { useDebounce } from "@/shared/hooks/useDebounce";

import { MealPlanningSummaryCards } from "../components/MealPlanningSummaryCards";
import { MealPlanningTable } from "../components/MealPlanningTable";

import { pageActionMenu } from "../configs/pageActionMenu";
import { useMealPlanning } from "../hooks/useMealPlanning";

import type { IMealType } from "../types/mealPlanning.types";

export const MealPlanningPage = () => {
  const [meal, setMeal] = useState<IMealType>("breakfast");

  const [cursor, setCursor] = useState<number | undefined>();

  const [previousCursors, setPreviousCursors] = useState<
    (number | undefined)[]
  >([]);

  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isPending, isError, refetch, isFetching } = useMealPlanning({
    meal,
    limit: 50,

    ...(cursor !== undefined ? { cursor } : {}),

    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
  });

  const planning = data?.data;

  const isUpdating = isFetching || search !== debouncedSearch;

  const menuItems = pageActionMenu(refetch, isFetching);

  const resetPage = () => {
    setCursor(undefined);
    setPreviousCursors([]);
  };

  const handleMealChange = (nextMeal: IMealType) => {
    if (nextMeal === meal) return;

    setMeal(nextMeal);
    resetPage();
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPage();
  };

  const handleNext = () => {
    if (isUpdating || planning?.nextCursor == null) {
      return;
    }

    setPreviousCursors((items) => [...items, cursor]);

    setCursor(planning.nextCursor);
  };

  const handlePrevious = () => {
    if (isUpdating || previousCursors.length === 0) {
      return;
    }

    const previous = previousCursors.at(-1);

    setPreviousCursors((items) => items.slice(0, -1));

    setCursor(previous);
  };

  return (
    <ManagementPage
      title="Meal Planning"
      description="View and manage today meal planning for your members."
      action={<PageActionMenu items={menuItems} placement="bottom-end" />}
    >
      <div className="space-y-6">
        <MealPlanningSummaryCards
          summary={planning?.summary}
          loading={isPending}
        />

        <MealPlanningTable
          planning={planning}
          activeMeal={meal}
          onMealChange={handleMealChange}
          search={search}
          onSearchChange={handleSearchChange}
          hasPrevious={previousCursors.length > 0}
          onPrevious={handlePrevious}
          onNext={handleNext}
          loading={isPending}
          fetching={isUpdating}
          error={isError}
          refetch={refetch}
        />
      </div>
    </ManagementPage>
  );
};
