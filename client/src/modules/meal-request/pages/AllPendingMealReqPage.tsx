import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import type { IPageActionMenuItem } from "@/shared/components/navigation/pageActionMenu.types";
import { formatDate, getLocalDate } from "@/shared/utils/date.utils";

import { ApprovalConfirmMessage } from "../components/approval/ApprovalConfirmMessage";
import { ApproveDateRangeModal } from "../components/approval/ApproveDateRangeModal";
import { MealRequestApprovalJobProgressCard } from "../components/approval/MealRequestApprovalJobProgressCard";
import { AllPendingMealReqTable } from "../components/pending/AllPendingMealReqTable";
import { ALL_PENDING_MEAL_REQ_MESSAGES } from "../configs/allPendingMealReq.messages";
import {
  APPROVAL_ACTIONS,
  APPROVAL_MENU_ORDER,
  type ApprovalActionKey,
} from "../configs/mealRequestApproval.config";
import { useAllPendingMealReq } from "../hooks/useAllPendingMealReq";
import { useMealRequestApproval } from "../hooks/useMealRequestApproval";
import type { ApproveDateRangeValues } from "../schemas/approveDateRange.schema";
import {
  filterByPeriod,
  getPeriodLabel,
  summarizeRequests,
  type ApprovalSummary,
} from "../utils/mealRequestApproval.summary";

type QuickApprovalKey = Exclude<ApprovalActionKey, "range">;

export const AllPendingMealReqPage = () => {
  const { data, isPending, isError, refetch } = useAllPendingMealReq();
  const approval = useMealRequestApproval();
  const [isRangeOpen, setIsRangeOpen] = useState(false);

  const requests = useMemo(() => data?.data ?? [], [data]);
  const today = getLocalDate();

  // What each quick action would approve, so the menu and the confirm message agree
  const quickSummaries = useMemo<Record<QuickApprovalKey, ApprovalSummary>>(
    () => ({
      eligible: summarizeRequests(
        filterByPeriod(requests, { type: "eligible" }, today),
      ),
      today: summarizeRequests(
        filterByPeriod(requests, { type: "today" }, today),
      ),
    }),
    [requests, today],
  );

  const handleQuickApproval = (key: QuickApprovalKey) => {
    const config = APPROVAL_ACTIONS[key];

    approval.queueScopeApproval(key, {
      title: config.title,
      message: (
        <ApprovalConfirmMessage
          description={config.description}
          periodLabel={getPeriodLabel({ type: key }, today)}
          summary={quickSummaries[key]}
        />
      ),
    });
  };

  const handleRangeSubmit = (
    { fromDate, toDate }: ApproveDateRangeValues,
    summary: ApprovalSummary,
  ) => {
    approval.queueRangeApproval(
      { fromDate, toDate },
      {
        title: APPROVAL_ACTIONS.range.title,
        message: (
          <ApprovalConfirmMessage
            description={`Queue approval for pending meal requests from ${formatDate(fromDate)} through ${formatDate(toDate)}?`}
            periodLabel={getPeriodLabel(
              { type: "range", fromDate, toDate },
              today,
            )}
            summary={summary}
          />
        ),
        onQueued: () => setIsRangeOpen(false),
      },
    );
  };

  const items: IPageActionMenuItem[] = APPROVAL_MENU_ORDER.map((key) => {
    const { menuLabel, icon } = APPROVAL_ACTIONS[key];

    if (key === "range") {
      return {
        label: menuLabel,
        icon,
        onClick: () => setIsRangeOpen(true),
        disabled: approval.isBlocked,
      };
    }

    const count = quickSummaries[key].requestCount;

    return {
      label: count > 0 ? `${menuLabel} (${count})` : menuLabel,
      icon,
      onClick: () => handleQuickApproval(key),
      // Nothing to approve (or still loading): no empty job is queued
      disabled: approval.isBlocked || count === 0,
    };
  });

  const renderList = () => {
    if (isError) {
      const { title, description } = ALL_PENDING_MEAL_REQ_MESSAGES.error;

      return (
        <ErrorState
          title={title}
          description={description}
          onRetry={() => void refetch()}
        />
      );
    }

    if (!isPending && requests.length === 0) {
      const { title, description } = ALL_PENDING_MEAL_REQ_MESSAGES.empty;

      return <EmptyState title={title} description={description} />;
    }

    return <AllPendingMealReqTable requests={requests} isPending={isPending} />;
  };

  return (
    <ManagementPage
      title="All Pending Meal Requests"
      description="Review, approve, reject, and manage pending meal requests from all members."
      action={<PageActionMenu items={items} />}
    >
      <div className="space-y-5">
        {approval.jobId !== null && (
          <MealRequestApprovalJobProgressCard
            jobId={approval.jobId}
            query={approval.approvalJobQuery}
            onRetry={approval.retry}
            isRetryPending={approval.isRetryPending}
            isRetryError={approval.isRetryError}
          />
        )}

        {renderList()}
      </div>

      {isRangeOpen && (
        <ApproveDateRangeModal
          requests={requests}
          isBlocked={approval.isBlocked}
          onSubmit={handleRangeSubmit}
          onClose={() => setIsRangeOpen(false)}
        />
      )}
    </ManagementPage>
  );
};
