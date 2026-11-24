import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";

import {
  formatDateList,
  formatMealCount,
  pluralize,
  type ApprovalSummary,
} from "../../utils/mealRequestApproval.summary";

interface Props {
  description: string;
  periodLabel: string;
  summary: ApprovalSummary;
}

export const ApprovalConfirmMessage = ({
  description,
  periodLabel,
  summary,
}: Props) => {
  const { meals, dates } = summary;

  return (
    <RecordDeleteMessage
      description={`${description} It will be queued as a background job and you can follow its progress on this page. The numbers below come from the requests loaded on this page.`}
      details={[
        { label: "Period", value: periodLabel, highlight: true },
        { label: "Members", value: pluralize(summary.memberCount, "member") },
        {
          label: "Meal requests",
          value: pluralize(summary.requestCount, "request"),
        },
        {
          label: "Total meals",
          value: `${formatMealCount(meals.total)} ${meals.total === 1 ? "meal" : "meals"}`,
        },
        {
          label: "Breakdown",
          value: `Breakfast ${formatMealCount(meals.breakfast)} · Lunch ${formatMealCount(meals.lunch)} · Dinner ${formatMealCount(meals.dinner)}`,
        },
        {
          label: dates.length === 1 ? "Date" : "Dates",
          value: formatDateList(dates),
        },
      ]}
    />
  );
};
