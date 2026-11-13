import { useLocation } from "react-router-dom";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { Table } from "@/shared/components/ui/Table";

import { MemberHeader } from "@/shared/components/ui/MemberHeader";
import { MealEntryHistorySkeleton } from "../components/skeleton/MealEntryHistorySkeleton";
import { MEAL_ENTRY_MESSAGES } from "../configs/meal.entries.message";
import { useMealHistoryColumns } from "../configs/meal.history.columns";
import { useAllMembersMeal } from "../hooks/useAllMembersMeal";
import { useState } from "react";
import type { IMealEntry } from "../types/mealEntry.types";
import { AddMealEntryModal } from "../components/AddMealEntryModal";
import { Pagination } from "@/shared/components/ui/Pagination";

export const MealHistoryPage = () => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<IMealEntry | null>(null);
  const [page, setPage] = useState(1);
  const location = useLocation();

  const rawUserId = Number(location.state?.userId);
  const userId =
    Number.isSafeInteger(rawUserId) && rawUserId > 0 ? rawUserId : undefined;
  const { data, isPending } = useAllMembersMeal({
    page,
    limit: 25,
    ...(userId !== undefined ? { userId } : {}),
  });

  const handleEdit = (meal: IMealEntry) => {
    setSelectedMeal(meal);
    setIsEditOpen(true);
  };

  const columns = useMealHistoryColumns(handleEdit);

  if (isPending) {
    return <MealEntryHistorySkeleton />;
  }

  if (!data) {
    const { title, description } = MEAL_ENTRY_MESSAGES.empty;
    return (
      <EmptyState
        title={title}
        description={description}
      />
    );
  }

  const memberMeals = data.data;

  const name = memberMeals[0]?.user?.name;
  const avatar = memberMeals[0]?.user?.avatar;

  const totalMeals = Number(data.totalMeal ?? 0);

  return (
    <>
      <MemberHeader
        name={name}
        avatar={avatar}
        subtitle="Meal History"
        rightContent={
          <div className="text-right">
            <p className="text-xs text-base-content/60">Total Meals</p>
            <p className="font-bold">{totalMeals}</p>
          </div>
        }
      />

      <Table
        columns={columns}
        data={memberMeals}
        loading={isPending}
        message={MEAL_ENTRY_MESSAGES}
      />

      {data.meta.totalPages > 1 && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          onChange={setPage}
        />
      )}

      <AddMealEntryModal isOpen={isEditOpen} onClose={()=> {
        setIsEditOpen(false);
        setSelectedMeal(null);
      }} meal={selectedMeal ?? undefined}
      />

    </>
  );
};
