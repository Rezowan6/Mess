import { useActivePlans } from "@/modules/plan/hooks/useActivePlans";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { BackButton } from "@/shared/components/ui/BackButton";
import { PricingCardsSkeleton } from "../components/PricingCardsSkeleton";
import { PlanCard } from "../components/PlanCard";
import { useMemo } from "react";
import type { IPlan } from "@/modules/plan/types/plan.types";
import { useCurrentSubscription } from "../hooks/useCurrentSubscription";

import { ActionLink } from "@/shared/components/ui/ActionLink";
import { ROUTES } from "@/shared/constants/routes";
import { useTenantSubscriptions } from "../hooks/useTenantSubscriptions";

export const UpgradePlanPage = () => {
  const { data, isPending, isError, refetch } = useActivePlans();
  const { data: currentSubscriptionData } = useCurrentSubscription();
  const { data: subscriptionsData } = useTenantSubscriptions();

  const pendingSubscription = subscriptionsData?.data?.find(
    (subscription) => subscription.status === "pending",
  );

  const currentPlanId = currentSubscriptionData?.data?.planId;

  const plans = data?.data ?? [];

  const allFeatures = useMemo(() => {
    const featureMap = new Map<number, IPlan["features"][number]>();

    plans.forEach((plan) => {
      plan.features?.forEach((feature) => {
        if (!featureMap.has(feature.id)) {
          featureMap.set(feature.id, feature);
        }
      });
    });

    return Array.from(featureMap.values());
  }, [plans]);

  return (
    <ManagementPage
      title="Choose Your Plan"
      description="Compare plans and choose the best subscription for your mess."
      footer={<BackButton />}
    >
      {isPending && <PricingCardsSkeleton />}

      {isError && (
        <ErrorState
          title="Unable to load plans"
          description="We could not load the available subscription plans."
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && plans.length === 0 && (
        <EmptyState
          title="No plans available"
          description="There are no active subscription plans available right now."
        />
      )}

      {pendingSubscription && !isPending && !isError && (
        <EmptyState
          title="Complete your pending subscription"
          description="You already have a pending subscription request. Complete the current bKash payment before choosing another plan."
          action={
            <ActionLink to={ROUTES.SUBSCRIPTION}>Open Billing</ActionLink>
          }
        />
      )}

      {!isPending && !isError && !pendingSubscription && plans.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              allFeatures={allFeatures}
              currentPlanId={currentPlanId}
              hasCurrentSubscription={Boolean(
                currentSubscriptionData?.data?.id,
              )}
            />
          ))}
        </div>
      )}
    </ManagementPage>
  );
};
