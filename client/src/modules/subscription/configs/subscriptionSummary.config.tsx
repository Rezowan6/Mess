import type { ReactNode } from "react";

import { SubscriptionStatusBadge } from "../components/shared/SubscriptionStatusBadge";
import type { ISubscription } from "../types/subscription.types";
import { formatDate } from "@/shared/utils/date.utils";
import type { TimelineTone } from "@/shared/components/ui/Timeline";

export interface SubscriptionSummaryCard {
  title: string;
  key: string;
  value: ReactNode;
  tone: TimelineTone;
}

export const getSubscriptionSummaryCards = (
  subscription: ISubscription,
): SubscriptionSummaryCard[] => [
  {
    title: "Current Plan",
    key: "currentPlan",
    value: subscription?.plan?.name ?? "N/A",
    tone: "warning",
  },
  {
    title: "Subscription Status",
    key: "subscriptionStatus",
    value: <SubscriptionStatusBadge status={subscription.status} />,
    tone: "success",
  },
  {
    title: "Current Amount",
    key: "currentAmount",
    value: `৳${subscription.amount}`,
    tone: "info",
  },
  {
    title: "Next Renewal",
    key: "nextRenewal",
    value: subscription.endDate
      ? formatDate(subscription.endDate)
      : "No Renewal",
    tone: "purple",
  },
];
