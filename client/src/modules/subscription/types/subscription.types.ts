import type { IPlan } from "@/modules/plan/types/plan.types";

export type SubscriptionStatusType =
  "active" | "pending" | "expired" | "cancelled";

export type SubscriptionChangeType =
  "initial" | "renewal" | "upgrade" | "downgrade";

export interface ISubscription {
  id: number;
  tenantId: number;
  planId: number;
  status: SubscriptionStatusType;
  amount: string;
  isFreeTrial: boolean;
  startDate: string;
  endDate: string | null;
  changeType?: SubscriptionChangeType;
  replacesSubscriptionId?: number | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  updatedAt: string;
  plan?: IPlan;
}

export interface IChangeSubscriptionPlanPayload {
  planId: number;
}
