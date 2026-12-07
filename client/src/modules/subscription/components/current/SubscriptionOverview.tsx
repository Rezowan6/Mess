import { IconBox } from "@/shared/components/ui/IconBox";
import { Crown } from "lucide-react";
import type { ISubscription } from "../../types/subscription.types";
import { SubscriptionStatusBadge } from "../shared/SubscriptionStatusBadge";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionOverview = ({ subscription }: Props) => {
  return (
    <div className="rounded-theme-xl border border-theme-success/30 bg-theme-success/10 p-6 shadow-theme-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <IconBox
            icon={<Crown size={28} />}
            bgClassName="bg-theme-warning/10"
            textClassName="text-theme-warning"
          />

          <div>
            <h2 className="text-2xl font-bold">Subscription & Billing</h2>

            <p className="mt-1 text-sm text-theme-text-muted">
              View your current subscription, billing status, payment history,
              and manage your plan.
            </p>
          </div>
        </div>
        <SubscriptionStatusBadge status={subscription.status} />
      </div>
    </div>
  );
};
