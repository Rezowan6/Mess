import { formatDate, formatDateForInput } from "@/shared/utils/date.utils";

import type { IMyPendingMealReq } from "../types/mealRequest.types";

export type ApprovalPeriod =
  | { type: "today" }
  | { type: "eligible" }
  | { type: "range"; fromDate: string; toDate: string };

export interface ApprovalSummary {
  requestCount: number;
  memberCount: number;
  /** Every day that has requests, YYYY-MM-DD, oldest first */
  dates: string[];
  meals: {
    breakfast: number;
    lunch: number;
    dinner: number;
    total: number;
  };
}

const MEAL_KEYS = ["breakfast", "lunch", "dinner"] as const;

// The member id is read from whichever field the request has, so two members
// with the same name are never counted as one
interface WithMember {
  userId?: number | string;
  requester: { id?: number | string; name: string };
}

const getMemberKey = (request: WithMember): string =>
  String(request.userId ?? request.requester.id ?? request.requester.name);

const toMealCount = (value: unknown): number => Number(value) || 0;

// ---------- Which requests ----------

// Only these can be approved: pending, and not in the future (the same rule as the Approve button of a row)
export const filterByPeriod = (
  requests: IMyPendingMealReq[],
  period: ApprovalPeriod,
  today: string,
): IMyPendingMealReq[] =>
  requests.filter((request) => {
    if (request.status !== "pending") return false;

    const date = formatDateForInput(request.date);

    switch (period.type) {
      case "today":
        return date === today;

      case "eligible":
        return date <= today;

      case "range":
        return (
          date >= period.fromDate && date <= period.toDate && date <= today
        );

      default:
        return false;
    }
  });

// ---------- What they add up to ----------

export const summarizeRequests = (
  requests: IMyPendingMealReq[],
): ApprovalSummary => {
  const members = new Set<string>();
  const dates = new Set<string>();
  const meals = { breakfast: 0, lunch: 0, dinner: 0, total: 0 };

  for (const request of requests) {
    members.add(getMemberKey(request));
    dates.add(formatDateForInput(request.date));

    for (const key of MEAL_KEYS) {
      const count = toMealCount(request[key]);

      meals[key] += count;
      meals.total += count;
    }
  }

  return {
    requestCount: requests.length,
    memberCount: members.size,
    dates: [...dates].sort(),
    meals,
  };
};

// ---------- Text ----------

// Half meals are possible, so a decimal shows only when it is needed
export const formatMealCount = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

export const pluralize = (
  count: number,
  singular: string,
  plural = `${singular}s`,
): string => `${count} ${count === 1 ? singular : plural}`;

// One day: "12 Nov". A few days: "12 Nov, 14 Nov". Many days: "12 Nov – 24 Nov (9 days)".
export const formatDateList = (dates: string[], maxListed = 4): string => {
  if (dates.length === 0) return "—";

  if (dates.length <= maxListed) {
    return dates.map((date) => formatDate(date)).join(", ");
  }

  return `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])} (${dates.length} days)`;
};

export const getPeriodLabel = (
  period: ApprovalPeriod,
  today: string,
): string => {
  switch (period.type) {
    case "today":
      return `Today (${formatDate(today)})`;

    case "eligible":
      return `Up to today (${formatDate(today)})`;

    case "range":
      return period.fromDate === period.toDate
        ? formatDate(period.fromDate)
        : `${formatDate(period.fromDate)} – ${formatDate(period.toDate)}`;
  }
};
