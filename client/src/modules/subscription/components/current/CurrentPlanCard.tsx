import { PricingCardFeatures } from "@/shared/components/ui/PricingCardFeatures";
import { PricingCardHeader } from "@/shared/components/ui/PricingCardHeader";

import type { IPlan } from "@/modules/plan/types/plan.types";
import type { ISubscription } from "../../types/subscription.types";
import { SubscriptionStatusBadge } from "../shared/SubscriptionStatusBadge";
import { CalendarDays, Clock3, CreditCard, Gift, Users } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { formatDate } from "@/shared/utils/date.utils";

import {
  getRemainingSubscriptionDays,
  isSubscriptionExpiringSoon,
} from "../../utils/subscription.utils";

interface Props {
  plan: IPlan;
  subscription: ISubscription;
}

export const CurrentPlanCard = ({ plan, subscription }: Props) => {
  const remainingDays = getRemainingSubscriptionDays(subscription);
  const expiringSoon = isSubscriptionExpiringSoon(subscription);
  return (
    <div className="rounded-theme-xl border border-theme-border bg-theme-card p-5 shadow-theme-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-theme-text">{plan.name}</h2>

            <Badge variant="info" size="sm">
              Current Plan
            </Badge>

            {expiringSoon && (
              <Badge variant="warning" size="sm">
                Expiring Soon
              </Badge>
            )}
          </div>

          <p className="mt-2 text-sm text-theme-text-muted">
            {plan.description || "Your current subscription plan."}
          </p>
        </div>

        <PricingCardHeader plan={plan} />

        <SubscriptionStatusBadge status={subscription.status} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-theme-lg bg-theme-surface p-4">
          <div className="flex items-center gap-2 text-theme-text-muted">
            <CreditCard size={17} />
            <span className="text-xs">Amount</span>
          </div>

          <p className="mt-2 text-lg font-bold">
            {plan.currency} {subscription.amount}
          </p>
        </div>

        <div className="rounded-theme-lg bg-theme-surface p-4">
          <div className="flex items-center gap-2 text-theme-text-muted">
            <Users size={17} />
            <span className="text-xs">Maximum Members</span>
          </div>

          <p className="mt-2 text-lg font-bold">
            {plan.maxMembers === -1 ? "Unlimited" : plan.maxMembers}
          </p>
        </div>

        <div className="rounded-theme-lg bg-theme-surface p-4">
          <div className="flex items-center gap-2 text-theme-text-muted">
            <Clock3 size={17} />
            <span className="text-xs">Remaining</span>
          </div>

          <p className="mt-2 text-lg font-bold">
            {remainingDays === null ? "No expiry" : `${remainingDays} days`}
          </p>
        </div>

        <div className="rounded-theme-lg bg-theme-surface p-4">
          <div className="flex items-center gap-2 text-theme-text-muted">
            <Gift size={17} />
            <span className="text-xs">Billing Type</span>
          </div>

          <p className="mt-2 text-lg font-bold">
            {subscription.isFreeTrial ? "Free Trial" : "Paid"}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-theme-border pt-5 sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <CalendarDays size={18} className="text-theme-text-muted" />

          <div>
            <p className="text-xs text-theme-text-muted">Start Date</p>
            <p className="text-sm font-semibold">
              {formatDate(subscription.startDate)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <CalendarDays size={18} className="text-theme-text-muted" />

          <div>
            <p className="text-xs text-theme-text-muted">End Date</p>
            <p className="text-sm font-semibold">
              {subscription.endDate
                ? formatDate(subscription.endDate)
                : "No expiry"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 border-t border-theme-border pt-5">
        <h3 className="mb-3 text-sm font-semibold">Included Features</h3>

        <PricingCardFeatures features={plan.features ?? []} />
      </div>
    </div>
  );
};
