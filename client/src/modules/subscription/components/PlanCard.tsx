import { useCreatePayment } from "@/modules/payment/hooks/useCreatePayment";
import { PaymentGateway } from "@/modules/payment/types/payment.types";
import type { IPlan } from "@/modules/plan/types/plan.types";
import { PricingCardAction } from "@/shared/components/ui/PricingCardAction";
import { PricingCardFeatures } from "@/shared/components/ui/PricingCardFeatures";
import { PricingCardHeader } from "@/shared/components/ui/PricingCardHeader";
import { ROUTES } from "@/shared/constants/routes";
import type { ApiResponse } from "@/shared/types/api.types";
import { useNavigate } from "react-router-dom";
import { useCreateSubscription } from "../hooks/useCreateSubscription";
import type { ISubscription } from "../types/subscription.types";
import { isPopularPlan } from "@/modules/plan/utils/plan.utils";
import { Badge } from "@/shared/components/ui/Badge";
import { showApiErrorToast } from "@/shared/utils/toast";

interface Props {
  plan: IPlan;
  allFeatures?: IPlan["features"];
  currentPlanId?: number;
}

export const PlanCard = ({ plan, allFeatures, currentPlanId }: Props) => {
  const createSubscription = useCreateSubscription();
  const createPayment = useCreatePayment();
  const navigate = useNavigate();
  const idempotencyKey = window.crypto.randomUUID();

  const handleChoosePlan = () => {
    if (createSubscription.isPending || createPayment.isPending) {
      return;
    }
    createSubscription.mutate(
      {
        planId: plan.id,
      },
      {
        onSuccess: (response: ApiResponse<ISubscription>) => {
          const subscription = response?.data;

          createPayment.mutate(
            {
              subscriptionId: subscription.id,
              gateway: PaymentGateway.BKASH,
              idempotencyKey,
            },
            {
              onSuccess: (paymentResponse) => {
                const redirectUrl = paymentResponse.data?.redirectUrl;

                if (!redirectUrl) {
                  navigate(
                    `${ROUTES.PAYMENT}/result/${paymentResponse.data.id}`,
                    {
                      replace: true,
                    },
                  );

                  return;
                }

                navigate(`${ROUTES.PAYMENT}/checkout`, {
                  replace: true,
                  state: {
                    redirectUrl,
                    paymentId: paymentResponse.data.id,
                  },
                });
              },
              onError: (error) => {
                showApiErrorToast(error);
                createPayment.reset();
              },
            },
          );
        },
        onError: (error) => {
          showApiErrorToast(error);
          createSubscription.reset();
        },
      },
    );
  };

  const isCurrentPlan = currentPlanId === plan.id;
  const isPopular = isPopularPlan(plan);

  return (
    <div
      className={`relative flex h-full flex-col rounded-2xl border bg-theme-card p-6 shadow-theme-sm transition duration-300 hover:-translate-y-1 hover:shadow-theme-lg sm:p-8 ${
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
          label={isCurrentPlan ? "Current Plan" : "Choose Plan"}
          isPopular={isPopular}
          onClick={isCurrentPlan ? undefined : handleChoosePlan}
          loading={createSubscription.isPending || createPayment.isPending}
          disabled={
            isCurrentPlan ||
            createSubscription.isPending ||
            createPayment.isPending
          }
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
