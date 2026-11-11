import { Check, CheckCheck } from "lucide-react";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { formatDateForInput, getLocalDate } from "@/shared/utils/date.utils";
import { AllPendingMealReqTable } from "../components/pending/AllPendingMealReqTable";
import { useAllPendingMealReq } from "../hooks/useAllPendingMealReq";
import { useApproveAllMealReq } from "../hooks/useApproveAllMealReq";

export const AllPendingMealReqPage = () => {
  const { data, isPending } = useAllPendingMealReq();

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

    openConfirm({
      title: isToday
        ? "Approve Today's Meal Requests"
        : "Approve All Eligible Meal Requests",

      message: isToday
        ? "Are you sure you want to approve all pending meal requests for today?"
        : "Are you sure you want to approve all pending meal requests from past dates and today?",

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

  return (
    <ManagementPage
      title="All Pending Meal Requests"
      description="Review, approve, reject, and manage pending meal requests from all members."
      action={
        <div className="flex flex-col md:flex-row items-center justify-end gap-2">
          {hasEligiblePending && (
            <Button
              variant="success"
              leftIcon={<CheckCheck size={16} />}
              disabled={approveAllMutation.isPending}
              onClick={() => handleApproveAll("eligible")}
            >
              Approve All
            </Button>
          )}

          {hasTodayPending && (
            <Button
              variant="success"
              leftIcon={<Check size={16} />}
              disabled={approveAllMutation.isPending}
              onClick={() => handleApproveAll("today")}
            >
              Approve Today
            </Button>
          )}
        </div>
      }
    >
      <AllPendingMealReqTable requests={requests} isPending={isPending} />
    </ManagementPage>
  );
};
