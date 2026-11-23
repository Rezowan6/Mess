import { MealRequestApprovalJobStatus } from "./mealRequestApprovalJob.interface.js";

export const calculateApprovalJobProgress = ({
  status,
  totalCount,
  processedCount,
  materializationComplete,
  retryRequested,
}: {
  status: MealRequestApprovalJobStatus;
  totalCount: number;
  processedCount: number;
  materializationComplete: boolean;
  retryRequested: boolean;
}): number => {
  if (status === MealRequestApprovalJobStatus.COMPLETED) return 100;
  if (totalCount === 0) {
    return materializationComplete && !retryRequested ? 100 : 0;
  }

  const progress = Math.floor((processedCount / totalCount) * 100);
  return Math.min(
    materializationComplete && !retryRequested ? 100 : 99,
    progress,
  );
};
