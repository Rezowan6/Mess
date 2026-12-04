import { useCreatePayment } from "@/modules/payment/hooks/useCreatePayment";
import { type PaymentGatewayType } from "@/modules/payment/types/payment.types";
import type { IPlan } from "@/modules/plan/types/plan.types";
import { PricingCardAction } from "@/shared/components/ui/PricingCardAction";
import { PricingCardFeatures } from "@/shared/components/ui/PricingCardFeatures";
import { PricingCardHeader } from "@/shared/components/ui/PricingCardHeader";
import { ROUTES } from "@/shared/constants/routes";
import { useNavigate } from "react-router-dom";
import { useCreateSubscription } from "../hooks/useCreateSubscription";
import { isPopularPlan } from "@/modules/plan/utils/plan.utils";
import { Badge } from "@/shared/components/ui/Badge";
import { useChangeSubscriptionPlan } from "../hooks/useChangeSubscriptionPlan";
import { useState } from "react";
import { PaymentGatewaySelectionModal } from "@/modules/payment/components/PaymentGatewaySelectionModal";

interface Props {
  plan: IPlan;
  allFeatures?: IPlan["features"];
  currentPlanId?: number;
  currentSubscriptionId?: number;
}

export const PlanCard = ({
  plan,
  allFeatures,
  currentPlanId,
  currentSubscriptionId,
}: Props) => {
  const createSubscription = useCreateSubscription();
  const createPayment = useCreatePayment();
  const changePlan = useChangeSubscriptionPlan();

  const navigate = useNavigate();

  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [selectedGateway, setSelectedGateway] =
    useState<PaymentGatewayType | null>(null);

  const isSubmitting =
    createSubscription.isPending ||
    createPayment.isPending ||
    changePlan.isPending;

  const handleGatewaySelect = async (gateway: PaymentGatewayType) => {
    if (isSubmitting) {
      return;
    }

    setSelectedGateway(gateway);

    try {
      const subscriptionResponse = currentSubscriptionId
        ? await changePlan.mutateAsync({
            subscriptionId: currentSubscriptionId,
            planId: plan.id,
          })
        : await createSubscription.mutateAsync({
            planId: plan.id,
          });

      const paymentResponse = await createPayment.mutateAsync({
        subscriptionId: subscriptionResponse.data.id,
        gateway,
        idempotencyKey: window.crypto.randomUUID(),
      });

      const payment = paymentResponse.data;

      setIsGatewayModalOpen(false);

      if (!payment.redirectUrl) {
        navigate(`${ROUTES.PAYMENT}/result/${payment.paymentId}`, {
          replace: true,
        });

        return;
      }

      navigate(`${ROUTES.PAYMENT}/checkout`, {
        replace: true,
        state: {
          redirectUrl: payment.redirectUrl,
          paymentId: payment.paymentId,
          gateway,
        },
      });
    } catch {
      // Centralized MutationCache handles error feedback.
      // Modal remains available for retry.
    }
  };

  const handleChoosePlan = () => {
    if (isSubmitting) {
      return;
    }

    setSelectedGateway(null);
    setIsGatewayModalOpen(true);
  };

  // const handleChoosePlan = async () => {
  //   if (
  //     createSubscription.isPending ||
  //     createPayment.isPending ||
  //     changePlan.isPending
  //   ) {
  //     return;
  //   }

  //   try {
  //     const subscriptionResponse = currentSubscriptionId
  //       ? await changePlan.mutateAsync({
  //           subscriptionId: currentSubscriptionId,
  //           planId: plan.id,
  //         })
  //       : await createSubscription.mutateAsync({
  //           planId: plan.id,
  //         });

  //     const subscription = subscriptionResponse.data;

  //     const paymentResponse = await createPayment.mutateAsync({
  //       subscriptionId: subscription.id,
  //       gateway: PaymentGateway.BKASH,
  //       idempotencyKey: window.crypto.randomUUID(),
  //     });

  //     const payment = paymentResponse.data;

  //     if (!payment.redirectUrl) {
  //       navigate(`${ROUTES.PAYMENT}/result/${payment.paymentId}`, {
  //         replace: true,
  //       });

  //       return;
  //     }

  //     navigate(`${ROUTES.PAYMENT}/checkout`, {
  //       replace: true,
  //       state: {
  //         redirectUrl: payment.redirectUrl,
  //         paymentId: payment.paymentId,
  //       },
  //     });
  //   } catch {
  //     // Central MutationCache already handles success/error feedback.
  //   }
  // };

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
          label={
            isCurrentPlan
              ? "Current Plan"
              : currentSubscriptionId
                ? "Change Plan"
                : "Choose Plan"
          }
          isPopular={isPopular}
          onClick={isCurrentPlan ? undefined : handleChoosePlan}
          loading={isSubmitting}
          disabled={isCurrentPlan || isSubmitting}
        />
        <PricingCardFeatures
          features={plan.features ?? []}
          allFeatures={allFeatures}
          showUnavailable={Boolean(allFeatures?.length)}
        />{" "}
        <PaymentGatewaySelectionModal
          isOpen={isGatewayModalOpen}
          plan={plan}
          isSubmitting={isSubmitting}
          selectedGateway={selectedGateway}
          onClose={() => {
            if (!isSubmitting) {
              setIsGatewayModalOpen(false);
              setSelectedGateway(null);
            }
          }}
          onSelect={handleGatewaySelect}
        />
      </div>
    </div>
  );
};
