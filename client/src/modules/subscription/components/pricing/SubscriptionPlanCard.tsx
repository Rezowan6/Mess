import { Crown } from "lucide-react";

import { PricingCardFeatures } from "@/shared/components/ui/PricingCardFeatures";
import { Button } from "@/shared/components/ui/Button";
import { Badge } from "@/shared/components/ui/Badge";
import type { IPlan } from "@/modules/plan/types/plan.types";

interface Props {
  plan: IPlan;
  selected?: boolean;
  onSelect: (plan: IPlan) => void;
}

export const SubscriptionPlanCard = ({
  plan,
  selected = false,
  onSelect,
}: Props) => {
  return (
    <div
      className={`relative rounded-theme-xl border bg-theme-card p-6 transition ${
        selected
          ? "border-theme-brand shadow-theme-brand"
          : "border-theme-border hover:border-theme-border-hover"
      }`}
    >
      {plan.name === "Standard" && (
        <div className="absolute right-4 top-4">
          <Badge variant="info" size="sm">
            Popular
          </Badge>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Crown size={20} />
        <h3 className="text-lg font-semibold">{plan.name}</h3>
      </div>

      <div className="mt-4">
        <span className="text-3xl font-bold">৳{plan.monthlyPrice}</span>
        <span className="text-sm text-theme-text-muted">/{plan.durationDays}</span>
      </div>

      {plan.description && (
        <p className="mt-3 text-sm text-theme-text-muted">{plan.description}</p>
      )}

      {plan.features?.length > 0 && (
        <div className="mt-5">
          <PricingCardFeatures
            features={plan.features}
            allFeatures={plan.features}
            showUnavailable
          />
        </div>
      )}

      <Button
        type="button"
        variant="success"
        className="mt-6 w-full"
        onClick={() => onSelect(plan)}
      >
        {selected ? "Selected" : "Choose Plan"}
      </Button>
    </div>
  );
};