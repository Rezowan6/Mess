export const MealRequestStatus = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type MealRequestStatus =
  (typeof MealRequestStatus)[keyof typeof MealRequestStatus];

// ===============================
// Meal Request Entity
// ===============================

export interface IMealRequest {
  id: number;

  tenantId: number;

  mealSessionId: number;

  userId: number;

  date: string;

  breakfast: number;

  lunch: number;

  dinner: number;

  status: MealRequestStatus;

  approvedBy?: number;

  approvedAt?: string;

  rejectedBy?: number;

  rejectedAt?: string;

  note?: string;

  createdAt: string;

  updatedAt: string;
}

// ===============================
// Create Meal Request Payload
// ===============================
interface MealRequest {
  breakfast: number;
  lunch: number;
  dinner: number;
}
export interface ICreateMealRequestPayload extends MealRequest {
  fromDate: string;
  toDate: string;
}
export interface ICreateMealRequestByDatePayload extends MealRequest {
  date: string;
}

// ===============================
// My Meal Request Response
// ===============================
export interface IMyPendingMealReqResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: IMyPendingMealReq[];
}
export interface requester {
  id: number;

  name: string;

  email: string;

  avatar?: string;
}

export interface mealSession {
  id: number;
  month: number;
  year: number;
  status: string;
}

// ===============================
// Pending Meal Request (Manager)
// ===============================

export interface IMyPendingMealReq {
  id: number;
  userId: number;
  date: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  requester: requester;
  mealSession: mealSession;
}

// ===============================
// Approve Range Payload
// ===============================

export interface IApproveRangeMealRequestPayload {
  fromDate: string;

  toDate: string;
}

export type MealRequestApprovalJobStatus =
  "pending" | "processing" | "completed" | "failed";

export interface IMealRequestApprovalJobProgress {
  jobId: number;
  status: MealRequestApprovalJobStatus;
  totalCount: number;
  processedCount: number;
  approvedCount: number;
  skippedCount: number;
  failedCount: number;
  progressPercent: number;
  startedAt: string | null;
  completedAt: string | null;
  lastHeartbeatAt: string | null;
  retryCount: number;
  lastError: string | null;
  errorCategory: "validation" | "business" | "transient" | "internal" | null;

  errorCode: string | null;
  diagnosticRef: string | null;
}

// ===============================
// Create Response
// ===============================

export interface ICreateMealRequestResponse {
  createdCount: number;

  skippedCount: number;

  skippedRequests: {
    date: string;

    reason: string;
  }[];
}
