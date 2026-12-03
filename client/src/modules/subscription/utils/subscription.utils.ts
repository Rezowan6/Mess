import type { ISubscription } from "../types/subscription.types";

export const normalizeSubscriptionStatus = (status: string): string =>
  status.toLowerCase();

export const getRemainingSubscriptionDays = (
  subscription: ISubscription,
): number | null => {
  if (!subscription.endDate) {
    return null;
  }

  const end = new Date(subscription.endDate).getTime();
  const now = Date.now();

  const remaining = Math.ceil((end - now) / (1000 * 60 * 60 * 24));

  return Math.max(remaining, 0);
};

export const isSubscriptionExpiringSoon = (
  subscription: ISubscription,
  threshold = 7,
): boolean => {
  const remainingDays = getRemainingSubscriptionDays(subscription);

  return (
    remainingDays !== null &&
    remainingDays > 0 &&
    remainingDays <= threshold &&
    normalizeSubscriptionStatus(subscription.status) === "active"
  );
};

export const isRenewalEligible = (subscription: ISubscription): boolean => {
  const status = normalizeSubscriptionStatus(subscription.status);

  return status === "active";
};
