import type { ReactNode } from "react";

import { formatDate } from "@/shared/utils/date.utils";
import type { ISubscription } from "../types/subscription.types";
import type { TimelineTone } from "@/shared/components/ui/Timeline";

export interface SubscriptionInfoItem {
  title: string;
  value: ReactNode;
  key: string;
  tone: TimelineTone;
}

export const getSubscriptionInfo = (
  subscription: ISubscription,
): SubscriptionInfoItem[] => [
  {
    title: "Plan",
    key: "plan",
    value: subscription.plan?.name ?? "N/A",
    tone: "warning",
  },
  {
    title: "Amount",
    key: "amount",
    value: `৳${subscription.amount}`,
    tone: "info",
  },
  {
    title: "Free Trial",
    key: "freeTrial",
    value: subscription.isFreeTrial ? "Yes" : "No",
    tone: "success",
  },
  {
    title: "Start Date",
    key: "startDate",
    value: formatDate(subscription.startDate),
    tone: "primary",
  },
  {
    title: "End Date",
    key: "endDate",
    value: subscription.endDate ? formatDate(subscription.endDate) : "N/A",
    tone: "purple",
  },
];
