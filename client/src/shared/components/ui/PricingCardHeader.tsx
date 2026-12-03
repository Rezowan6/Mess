import type { IPlan } from "@/modules/plan/types/plan.types";
import { isPopularPlan } from "@/modules/plan/utils/plan.utils";
import { Badge } from "@/shared/components/ui/Badge";

interface Props {
  plan: IPlan;
}

export const PricingCardHeader = ({ plan }: Props) => {
  const isPopular = isPopularPlan(plan);

  return (
    <>
      {isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge variant="success">Most Popular</Badge>
        </div>
      )}

      <h3 className="text-2xl font-bold">{plan.name}</h3>

      <p className="text-theme-text-muted">{plan.description}</p>

      <div className="flex items-end gap-1">
        <span className="text-3xl font-bold tracking-tight">
          {plan.currency} {plan.monthlyPrice}
        </span>

        <span className="pb-1 text-sm text-theme-text-muted">
          / {plan.durationDays} days
        </span>
      </div>

      <p className="text-sm text-theme-text-muted">
        {plan.maxMembers === -1
          ? "Unlimited Members"
          : `Up to ${plan.maxMembers} Members`}
      </p>
    </>
  );
};
