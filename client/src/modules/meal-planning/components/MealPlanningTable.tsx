import { CalendarDays, Users, Utensils } from "lucide-react";
import { useMemo } from "react";

import { Badge } from "@/shared/components/ui/Badge";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";
import { Tabs } from "@/shared/components/ui/Tabs";
import { formatDate } from "@/shared/utils/date.utils";
import { mealTabs } from "../configs/meal.tabs.config";
import { getMealPlanningColumns } from "../configs/mealPlanning.columns";
import type {
  IMealPlanningResponse,
  IMealType,
} from "../types/mealPlanning.types";
import { MealPlanningTableSkeleton } from "./MealPlanningTableSkeleton";

interface Props {
  planning?: IMealPlanningResponse["data"];
  activeMeal: IMealType;
  onMealChange: (meal: IMealType) => void;
  search: string;
  onSearchChange: (value: string) => void;
  hasPrevious: boolean;
  onPrevious: () => void;
  onNext: () => void;
  loading?: boolean;
  fetching?: boolean;
  error?: boolean;
  refetch?: () => void;
}

const SEARCH_PLACEHOLDERS = ["member name"];

export const MealPlanningTable = ({
  planning,
  activeMeal,
  onMealChange,
  search,
  onSearchChange,
  hasPrevious,
  onPrevious,
  onNext,
  loading = false,
  fetching = false,
  error = false,
  refetch,
}: Props) => {
  const columns = getMealPlanningColumns(activeMeal);
  const members = planning?.members ?? [];
  const planningDate = planning?.date;
  const hasNext = planning?.nextCursor !== null && planning?.nextCursor !== undefined;

  const formatCount = (value: number) =>
    Number.isInteger(value) ? String(value) : value.toFixed(1);

  const tabs = useMemo(
    () =>
      mealTabs.map((tab) => ({
        ...tab,
        label: loading
          ? tab.label
          : `${tab.label} (${formatCount(Number(planning?.summary?.[tab.key] ?? 0))})`,
      })),
    [loading, planning],
  );

  return (
    <div className="space-y-4">
      <div>
        <Tabs tabs={tabs} activeTab={activeMeal} onChange={onMealChange} />

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="soft-info"
            size="sm"
            leftIcon={<Utensils />}
            className="min-w-28 tabular-nums"
          >
            {activeMeal}
          </Badge>

          <Badge
            variant="soft-success"
            size="sm"
            leftIcon={<CalendarDays />}
            className="min-w-28 tabular-nums"
          >
            {!loading && planningDate ? formatDate(planningDate) : "â€”"}
          </Badge>

          <Badge
            variant="soft-secondary"
            size="sm"
            leftIcon={<Users />}
            className="min-w-28 tabular-nums"
          >
            {loading
              ? "â€”"
              : `${members.length} ${members.length === 1 ? "member" : "members"} shown`}
          </Badge>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholderTexts={SEARCH_PLACEHOLDERS}
      />

      <div className="min-h-[30em]">
        {loading ? (
          <MealPlanningTableSkeleton />
        ) : (
          <Table
            columns={columns}
            data={members}
            error={error}
            refetch={refetch}
            rowKey="userId"
          />
        )}
      </div>

      {!loading && !error && (hasPrevious || hasNext) && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasPrevious || fetching}
            onClick={onPrevious}
            className="inline-flex h-9 items-center justify-center rounded-theme-md border border-theme-border bg-theme-info-soft px-4 text-sm font-medium text-theme-text shadow-theme-sm transition-all duration-200 hover:bg-theme-brand-subtle hover:text-theme-accent disabled:pointer-events-none disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={!hasNext || fetching}
            onClick={onNext}
            className="inline-flex h-9 items-center justify-center rounded-theme-md border border-theme-border bg-theme-info-soft px-4 text-sm font-medium text-theme-text shadow-theme-sm transition-all duration-200 hover:bg-theme-brand-subtle hover:text-theme-accent disabled:pointer-events-none disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
