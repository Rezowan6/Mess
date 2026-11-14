import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { useState } from "react";

import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import { MealPlanningSummaryCards } from "../components/MealPlanningSummaryCards";
import { MealPlanningTable } from "../components/MealPlanningTable";
import { pageActionMenu } from "../configs/pageActionMenu";
import { useMealPlanning } from "../hooks/useMealPlanning";
import type { IMealType } from "../types/mealPlanning.types";

export const MealPlanningPage = () => {
  const [meal, setMeal] = useState<IMealType>("breakfast");
  const [cursor, setCursor] = useState<number | undefined>();
  const [previousCursors, setPreviousCursors] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const { data, isPending, isError, refetch, isFetching } = useMealPlanning({
    meal,
    limit: 50,
    ...(cursor !== undefined ? { cursor } : {}),
    ...(search.trim() ? { search } : {}),
  });
  const menuItems = pageActionMenu(refetch, isFetching);

  const planning = data?.data;

  const resetPage = () => {
    setCursor(undefined);
    setPreviousCursors([]);
  };

  const handleMealChange = (nextMeal: IMealType) => {
    setMeal(nextMeal);
    resetPage();
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPage();
  };

  const handleNext = () => {
    if (planning?.nextCursor === null || planning?.nextCursor === undefined) {
      return;
    }

    setPreviousCursors((items) => [...items, cursor ?? 0]);
    setCursor(planning.nextCursor);
  };

  const handlePrevious = () => {
    if (previousCursors.length === 0) {
      return;
    }

    setPreviousCursors((items) => {
      const previous = items.at(-1);
      setCursor(
        previous === 0 || previous === undefined ? undefined : previous,
      );
      return items.slice(0, -1);
    });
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
          fetching={isFetching}
          error={isError}
          refetch={refetch}
        />
      </div>
    </ManagementPage>
  );
};
