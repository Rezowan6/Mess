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
import { Pagination } from "@/shared/components/ui/Pagination";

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

  const normalizedSearch = search.trim().toLowerCase();
  const members = (planning?.members ?? []).filter((member) =>
    member.memberName.toLowerCase().includes(normalizedSearch),
  );

  const planningDate = planning?.date;
  const totalMembers = planning?.totalMembers;

  const hasNext =
    planning?.nextCursor !== null && planning?.nextCursor !== undefined;

  const formatCount = (value: number) =>
    Number.isInteger(value) ? String(value) : value.toFixed(1);

  const tabs = useMemo(
    () =>
      mealTabs.map((tab) => ({
        ...tab,
        label: loading
          ? tab.label
          : `${tab.label} (${formatCount(
              Number(planning?.summary?.[tab.key] ?? 0),
            )})`,
      })),
    [loading, planning?.summary],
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
            {!loading && planningDate ? formatDate(planningDate) : "—"}
          </Badge>

          <Badge
            variant="soft-secondary"
            size="sm"
            leftIcon={<Users />}
            className="min-w-28 tabular-nums"
          >
            {loading
              ? "—"
              : `${totalMembers} ${totalMembers === 1 ? "member" : "members"}`}
          </Badge>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        debounce={false}
      />

      <div className="relative min-h-[30em]" aria-busy={fetching}>
        {loading ? (
          <MealPlanningTableSkeleton />
        ) : (
          <>
            <div
              className={`
                transition-opacity duration-200 ease-in-out
                ${fetching ? "opacity-60" : "opacity-100"}
              `}
            >
              <Table
                columns={columns}
                data={members}
                error={error}
                refetch={refetch}
                rowKey="userId"
              />
            </div>

            {fetching && !error && (
              <div
                className="
                  pointer-events-none
                  absolute right-2 top-2
                  z-10
                  rounded-theme-md
                  border border-theme-border
                  bg-theme-card
                  px-3 py-1.5
                  text-xs
                  text-theme-text-muted
                  shadow-theme-sm
                "
                role="status"
                aria-live="polite"
              >
                Updating...
              </div>
            )}
          </>
        )}
      </div>

      {!loading && !error && (hasPrevious || hasNext) && (
        <Pagination
          hasPrevious={hasPrevious}
          hasNext={hasNext}
          onPrevious={onPrevious}
          onNext={onNext}
          loading={fetching}
        />
      )}
    </div>
  );
};
