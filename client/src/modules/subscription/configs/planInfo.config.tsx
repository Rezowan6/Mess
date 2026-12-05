import type { ReactNode } from "react";

import type { ISubscription } from "../types/subscription.types";
import type { TimelineTone } from "@/shared/components/ui/Timeline";

export interface PlanInfoItem {
  title: string;
  key: string;
  value: ReactNode;
  tone: TimelineTone;
}

export const getPlanInfo = (subscription: ISubscription): PlanInfoItem[] => [
  {
    title: "Monthly Price",
    key: "monthlyPrice",
    value: `৳${subscription.plan?.monthlyPrice ?? "0.00"}`,
    tone: "info",
  },
  {
    title: "Yearly Price",
    key: "yearlyPrice",
    value: `৳${subscription.plan?.yearlyPrice ?? "0.00"}`,
    tone: "success",
  },
  {
    title: "Max Members",
    key: "maxMembers",
    value:
      subscription.plan?.maxMembers === -1
        ? "Unlimited"
        : (subscription.plan?.maxMembers ?? "N/A"),
    tone: "warning",
  },
];
