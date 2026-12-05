export const MealRequestApprovalScope = {
  TODAY: "today",
  ELIGIBLE: "eligible",
  RANGE: "range",
} as const;

export type MealRequestApprovalScope =
  (typeof MealRequestApprovalScope)[keyof typeof MealRequestApprovalScope];

export const MealRequestApprovalJobStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestApprovalJobStatus =
  (typeof MealRequestApprovalJobStatus)[keyof typeof MealRequestApprovalJobStatus];

export const MealRequestApprovalJobItemStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestApprovalJobItemStatus =
  (typeof MealRequestApprovalJobItemStatus)[keyof typeof MealRequestApprovalJobItemStatus];

export type MealRequestApprovalJobItemResult = "approved" | "skipped";

export interface IEnqueueMealRequestApprovalJob {
  tenantId: number;
  mealSessionId: number;
  initiatedBy: number;
  scope: MealRequestApprovalScope;
  fromDate?: Date;
  toDate?: Date;
  idempotencyKey?: string;
}
export type ApprovalJobErrorCategory =
  | "validation"
  | "business"
  | "transient"
  | "internal";

export interface IMealRequestApprovalJobProgress {
  jobId: number;
  status: MealRequestApprovalJobStatus;
  totalCount: number;
  processedCount: number;
  approvedCount: number;
  skippedCount: number;
  failedCount: number;
  progressPercent: number;
  startedAt: Date | null;
  completedAt: Date | null;
  lastHeartbeatAt: Date | null;
  retryCount: number;
  lastError: string | null;
  errorCategory: ApprovalJobErrorCategory | null;
  errorCode: string | null;
  diagnosticRef: string | null;
}
