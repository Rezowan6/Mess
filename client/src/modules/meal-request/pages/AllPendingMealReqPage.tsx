import { Check, CheckCheck } from "lucide-react";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { formatDateForInput, getLocalDate } from "@/shared/utils/date.utils";
import { AllPendingMealReqTable } from "../components/pending/AllPendingMealReqTable";
import { useAllPendingMealReq } from "../hooks/useAllPendingMealReq";
import { useApproveAllMealReq } from "../hooks/useApproveAllMealReq";
import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import type { IPageActionMenuItem } from "@/shared/components/navigation/pageActionMenu.types";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";

export const AllPendingMealReqPage = () => {
  const { data, isPending, isError, refetch } = useAllPendingMealReq();

  const approveAllMutation = useApproveAllMealReq();

  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);

  const requests = data?.data ?? [];
  const currentDate = getLocalDate();

  const hasTodayPending = requests.some(
    (request) =>
      request.status === "pending" &&
      formatDateForInput(request.date) === currentDate,
  );

  const hasEligiblePending = requests.some(
    (request) =>
      request.status === "pending" &&
      formatDateForInput(request.date) <= currentDate,
  );

  const handleApproveAll = (scope: "today" | "eligible") => {
    const isToday = scope === "today";

    const targetRequests = requests.filter((request) => {
      if (request.status !== "pending") return false;

      const requestDate = formatDateForInput(request.date);

      return isToday ? requestDate === currentDate : requestDate <= currentDate;
    });

    const totalMembers = new Set(
      targetRequests.map((request) => request.userId),
    ).size;

    const totalMeals = targetRequests.reduce(
      (total, request) =>
        total +
        [request.breakfast, request.lunch, request.dinner].reduce(
          (mealTotal, value) => {
            const quantity = Number(value);

            return (
              mealTotal +
              (Number.isFinite(quantity) && quantity > 0 ? quantity : 0)
            );
          },
          0,
        ),
      0,
    );

    openConfirm({
      title: isToday
        ? "Approve Today's Meal Requests"
        : "Approve All Eligible Meal Requests",

      message: (
        <RecordDeleteMessage
          description={
            isToday
              ? "Are you sure you want to approve all pending meal requests for today?"
              : "Are you sure you want to approve all pending meal requests from past dates and today?"
          }
          details={[
            {
              label: "Total Members",
              value: totalMembers,
              highlight: true,
            },
            {
              label: "Total Meals",
              value: totalMeals,
              highlight: true,
            },
            {
              label: "Total Requests",
              value: targetRequests.length,
            },
          ]}
        />
      ),

      onConfirm: async () => {
        setLoading(true);

        try {
          await approveAllMutation.mutateAsync(scope);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const ITEMS: IPageActionMenuItem[] = [
    ...(hasEligiblePending
      ? [
          {
            label: "Approve All",
            icon: CheckCheck,
            onClick: () => handleApproveAll("eligible"),
            disabled: approveAllMutation.isPending,
          },
        ]
      : []),

    ...(hasTodayPending
      ? [
          {
            label: "Approve Today",
            icon: Check,
            onClick: () => handleApproveAll("today"),
            disabled: approveAllMutation.isPending,
          },
        ]
      : []),
  ];

  return (
    <ManagementPage
      title="All Pending Meal Requests"
      description="Review, approve, reject, and manage pending meal requests from all members."
      action={
        !isPending && !isError && ITEMS.length > 0 ? (
          <PageActionMenu items={ITEMS} />
        ) : undefined
      }
    >
      {isError ? (
        <ErrorState
          title="Failed to Load Meal Requests"
          description="Unable to load pending meal requests. Please try again."
          onRetry={() => void refetch()}
        />
      ) : !isPending && requests.length === 0 ? (
        <EmptyState
          title="No Pending Meal Requests"
          description="There are currently no pending meal requests to review."
        />
      ) : (
        <AllPendingMealReqTable requests={requests} isPending={isPending} />
      )}
    </ManagementPage>
  );
};
