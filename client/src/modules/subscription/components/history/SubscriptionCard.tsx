import { CalendarDays, CreditCard, Crown } from "lucide-react";

import { formatDate } from "@/shared/utils/date.utils";
import type { ISubscription } from "../../types/subscription.types";
import { SubscriptionStatusBadge } from "../shared/SubscriptionStatusBadge";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionCard = ({ subscription }: Props) => {
  return (
    <div className="rounded-theme-xl border border-theme-border bg-theme-card p-6 shadow-theme-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Crown size={20} />
            <h2 className="text-xl font-semibold">
              Plan #{subscription.planId}
            </h2>
          </div>

          <SubscriptionStatusBadge status={subscription.status} />
        </div>

        <div className="text-right">
          <p className="text-2xl font-bold text-theme-text">৳{subscription.amount}</p>
          <p className="text-xs text-theme-text-muted">Subscription Amount</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <CalendarDays size={18} className="text-theme-text-muted" />

          <div>
            <p className="text-xs text-theme-text-muted">Start Date</p>
            <p className="text-sm font-medium">
              {formatDate(subscription.startDate)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <CalendarDays size={18} className="text-theme-text-muted" />

          <div>
            <p className="text-xs text-theme-text-muted">End Date</p>
            <p className="text-sm font-medium">
              {subscription.endDate
                ? formatDate(subscription.endDate)
                : "No Expiry"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <CreditCard size={18} className="text-theme-text-muted" />

          <div>
            <p className="text-xs text-theme-text-muted">Payment Type</p>
            <p className="text-sm font-medium">
              {subscription.isFreeTrial ? "Free Trial" : "Paid"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
