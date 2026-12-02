import { ApiError } from "@/utils/ApiError.js";

import {
  SubscriptionStatus,
  type SubscriptionStatusType,
} from "./subscription.interface.js";

const allowedTransitions: Record<
  SubscriptionStatusType,
  readonly SubscriptionStatusType[]
> = {
  [SubscriptionStatus.FREE]: [
    SubscriptionStatus.ACTIVE,
    SubscriptionStatus.CANCELLED,
  ],

  [SubscriptionStatus.PENDING]: [
    SubscriptionStatus.ACTIVE,
    SubscriptionStatus.PENDING,
    SubscriptionStatus.CANCELLED,
  ],

  [SubscriptionStatus.ACTIVE]: [
    SubscriptionStatus.EXPIRED,
    SubscriptionStatus.CANCELLED,
  ],

  [SubscriptionStatus.EXPIRED]: [],

  [SubscriptionStatus.CANCELLED]: [],
};

export const assertSubscriptionStatusTransition = (
  currentStatus: SubscriptionStatusType,
  nextStatus: SubscriptionStatusType,
): void => {
  if (currentStatus === nextStatus) {
    return;
  }

  const allowed = allowedTransitions[currentStatus].includes(nextStatus);

  if (!allowed) {
    throw new ApiError(
      409,
      `Invalid subscription status transition: ${currentStatus} -> ${nextStatus}.`,
    );
  }
};
