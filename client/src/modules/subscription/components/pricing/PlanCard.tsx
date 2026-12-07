import type { IPlan } from "@/modules/plan/types/plan.types";
import { PricingCardAction } from "@/shared/components/ui/PricingCardAction";
import { PricingCardFeatures } from "@/shared/components/ui/PricingCardFeatures";
import { PricingCardHeader } from "@/shared/components/ui/PricingCardHeader";
import { ROUTES } from "@/shared/constants/routes";
import { useNavigate } from "react-router-dom";
import { isPopularPlan } from "@/modules/plan/utils/plan.utils";
import { Badge } from "@/shared/components/ui/Badge";

interface Props {
  plan: IPlan;
  allFeatures?: IPlan["features"];
  currentPlanId?: number;
  hasCurrentSubscription?: boolean;
}

export const PlanCard = ({
  plan,
  allFeatures,
  currentPlanId,
  hasCurrentSubscription = false,
}: Props) => {
  const navigate = useNavigate();
  const handleChoosePlan = () => {
    navigate(`${ROUTES.SUBSCRIPTION}/select-payment/${plan.id}`);
  };

  const isCurrentPlan = currentPlanId === plan.id;
  const isPopular = isPopularPlan(plan);

  return (
    <div
      className={`relative flex h-full flex-col rounded-theme-xl border bg-theme-card p-6 shadow-theme-sm transition duration-300 hover:-translate-y-1 hover:shadow-theme-lg sm:p-8 ${
        isPopular
          ? "border-theme-brand shadow-theme-brand"
          : "border-theme-border"
      }`}
    >
      <div className="space-y-3">
        <PricingCardHeader plan={plan} />
        {isCurrentPlan && (
          <div className="mb-3">
            <Badge
              variant="soft-success"
              size="sm"
              aria-label="Current subscription plan"
            >
              Current Plan
            </Badge>
          </div>
        )}
        <PricingCardAction
          label={
            isCurrentPlan
              ? "Current Plan"
              : hasCurrentSubscription
                ? "Change Plan"
                : "Choose Plan"
          }
          isPopular={isPopular}
          onClick={isCurrentPlan ? undefined : handleChoosePlan}
          disabled={isCurrentPlan}
        />
        <PricingCardFeatures
          features={plan.features ?? []}
          allFeatures={allFeatures}
          showUnavailable={Boolean(allFeatures?.length)}
        />{" "}
      </div>
    </div>
  );
};
