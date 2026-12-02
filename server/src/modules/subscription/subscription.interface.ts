export const SubscriptionStatus = {
  FREE: "FREE",
  ACTIVE: "ACTIVE",
  PENDING: "PENDING",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
} as const;

export const SubscriptionChangeType = {
  INITIAL: "INITIAL",
  RENEWAL: "RENEWAL",
  UPGRADE: "UPGRADE",
  DOWNGRADE: "DOWNGRADE",
} as const;

export type SubscriptionChangeTypeValue =
  (typeof SubscriptionChangeType)[keyof typeof SubscriptionChangeType];

export const SUBSCRIPTION_STATUSES = Object.values(SubscriptionStatus);

export type SubscriptionStatusType =
  (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export interface ICreateSubscriptionInput {
  tenantId: number;
  planId: number;
  changeType?: SubscriptionChangeTypeValue;
  replacesSubscriptionId?: number | null;
}

export interface IUpdateSubscriptionInput {
  status?: SubscriptionStatusType;
  startDate?: Date;
  endDate?: Date | null;
  cancelledAt?: Date | null;
  cancelReason?: string | null;
}

export interface ISubscriptionFilters {
  tenantId?: number;
  status?: SubscriptionStatusType;
  isFreeTrial?: boolean;
}
