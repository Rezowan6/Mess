import { useState } from "react";
import { Table } from "@/shared/components/ui/Table";

import { Badge } from "@/shared/components/ui/Badge";
import { Pagination } from "@/shared/components/ui/Pagination";
import { formatDate, getLocalDate } from "@/shared/utils/date.utils";
import { TodayMealEntryPageSkeleton } from "../components/skeleton/TodayMealEntryPageSkeleton";
import { TodayMealEntryInfoCard } from "../components/TodayMealEntryInfoCard";
import { MEAL_ENTRY_MESSAGES } from "../configs/meal.entries.message";
import { useTodayMealEntryColumns } from "../configs/todayMealEntry.columns";
import { useTodayMealEntries } from "../hooks";

export const TodayMealEntriesPage = () => {
  const [page, setPage] = useState(1);
  const columns = useTodayMealEntryColumns();

  const today = getLocalDate();

  const { data, isPending, refetch } = useTodayMealEntries({
    date: today,
    page,
    limit: 100,
  });

  const entries = data?.data ?? [];
  const createdAt = entries[0]?.createdAt;
  const summary = data?.summary ?? {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    guest: 0,
    totalMeal: 0,
  };

  if (isPending) {
    return <TodayMealEntryPageSkeleton />;
  }

  return (
    <>
      {createdAt && (
        <Badge variant="soft-secondary" size="sm">
          {formatDate(createdAt)}
        </Badge>
      )}
      {/* Summary card */}
      <TodayMealEntryInfoCard
        summary={summary}
        memberCount={data?.memberCount ?? entries.length}
      />
      {/* Table */}
      <Table
        columns={columns}
        data={entries}
        loading={isPending}
        error={false}
        refetch={refetch}
        message={MEAL_ENTRY_MESSAGES}
      />
      {data?.meta.totalPages && data.meta.totalPages > 1 && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          onChange={setPage}
        />
      )}
    </>
  );
};
