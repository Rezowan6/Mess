import {
  formatDateList,
  formatMealCount,
  type ApprovalSummary,
} from "../../utils/mealRequestApproval.summary";

interface StatProps {
  value: string | number;
  label: string;
}

const Stat = ({ value, label }: StatProps) => (
  <div className="rounded-theme-md border border-theme-border bg-theme-surface p-3 text-center">
    <p className="text-xl font-bold tabular-nums text-theme-text">{value}</p>
    <p className="text-xs text-theme-text-muted">{label}</p>
  </div>
);

interface Props {
  summary: ApprovalSummary;
}

export const ApprovalSummaryStats = ({ summary }: Props) => {
  if (summary.requestCount === 0) {
    return (
      <p
        role="status"
        className="rounded-theme-lg border border-dashed border-theme-border p-4 text-center text-sm text-theme-text-muted"
      >
        No pending meal requests found in this date range.
      </p>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-3 rounded-theme-lg border border-theme-border bg-theme-surface-hover p-4"
    >
      <div className="grid grid-cols-3 gap-2">
        <Stat
          value={summary.memberCount}
          label={summary.memberCount === 1 ? "Member" : "Members"}
        />
        <Stat
          value={summary.requestCount}
          label={summary.requestCount === 1 ? "Request" : "Requests"}
        />
        <Stat
          value={formatMealCount(summary.meals.total)}
          label={summary.meals.total === 1 ? "Meal" : "Meals"}
        />
      </div>

      <p className="text-xs leading-5 text-theme-text-muted">
        <span className="font-medium text-theme-text">
          {summary.dates.length === 1 ? "Date" : "Dates"}:
        </span>{" "}
        {formatDateList(summary.dates)}
      </p>
    </div>
  );
};
