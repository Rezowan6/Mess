import { usePlans } from "@/modules/plan/hooks/usePlans";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { useMemo } from "react";
import { CurrentPlanCard } from "../components/CurrentPlanCard";
import { ExpiryAlert } from "../components/ExpiryAlert";
import { SubscriptionSkeleton } from "../components/SubscriptionSkeleton";
import { SubscriptionSummaryCards } from "../components/SubscriptionSummaryCards";
import { UpgradeButton } from "../components/UpgradeButton";
import { useCurrentSubscription } from "../hooks/useCurrentSubscription";
import { usePayments } from "@/modules/payment/hooks/usePayments";
import { useTenantSubscriptions } from "../hooks/useTenantSubscriptions";
import { getLatestFailedPayment } from "@/modules/payment/utils/payment.utils";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { SubscriptionStatusBadge } from "../components/SubscriptionStatusBadge";
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { ROUTES } from "@/shared/constants/routes";
import { PaymentSummaryCards } from "@/modules/payment/components/PaymentSummaryCards";
import { SubscriptionActions } from "../components/SubscriptionActions";
import { normalizeSubscriptionStatus } from "../utils/subscription.utils";
import { useCreatePayment } from "@/modules/payment/hooks/useCreatePayment";
import { PaymentGateway } from "@/modules/payment/types/payment.types";
import { useNavigate } from "react-router-dom";
import { useRenewSubscription } from "../hooks/useRenewSubscription";

export const CurrentSubscriptionPage = () => {
  const navigate = useNavigate();
  const renewSubscription = useRenewSubscription();
  const createPayment = useCreatePayment();

  const {
    data: subscriptionData,
    isPending: subscriptionLoading,
    isError: subscriptionError,
    refetch: refetchSubscription,
  } = useCurrentSubscription();

  const { data: historyData, isPending: historyLoading } =
    useTenantSubscriptions();

  const {
    data: paymentsData,
    isPending: paymentsLoading,
    isError: paymentsError,
    refetch: refetchPayments,
  } = usePayments();

  const { data: plansData, isPending: plansLoading } = usePlans();

  const subscription = subscriptionData?.data ?? null;
  const subscriptions = historyData?.data ?? [];
  const payments = paymentsData?.data ?? [];
  const plans = plansData?.data ?? [];

  const displayedSubscription = useMemo(() => {
    if (subscription) {
      return subscription;
    }

    return (
      subscriptions.find(
        (item) => item.status === "expired" || item.status === "cancelled",
      ) ?? null
    );
  }, [subscription, subscriptions]);

  const handleRenew = async () => {
    if (
      renewSubscription.isPending ||
      createPayment.isPending ||
      !displayedSubscription
    ) {
      return;
    }

    try {
      const renewalResponse = await renewSubscription.mutateAsync(
        displayedSubscription.id,
      );

      const paymentResponse = await createPayment.mutateAsync({
        subscriptionId: renewalResponse.data.id,
        gateway: PaymentGateway.BKASH,
        idempotencyKey: window.crypto.randomUUID(),
      });

      const payment = paymentResponse.data;

      if (!payment.redirectUrl) {
        navigate(`${ROUTES.PAYMENT}/result/${payment.id}`, {
          replace: true,
        });

        return;
      }

      navigate(`${ROUTES.PAYMENT}/checkout`, {
        replace: true,
        state: {
          redirectUrl: payment.redirectUrl,
          paymentId: payment.id,
        },
      });
    } catch {
      // MutationCache handles centralized feedback.
    }
  };

  const currentPlan = useMemo(() => {
    if (!displayedSubscription) {
      return undefined;
    }

    return (
      displayedSubscription.plan ??
      plans.find((plan) => plan.id === displayedSubscription.planId)
    );
  }, [displayedSubscription, plans]);

  const failedPayment = useMemo(
    () =>
      getLatestFailedPayment(
        payments.filter((payment) =>
          displayedSubscription
            ? payment.subscriptionId === displayedSubscription.id
            : true,
        ),
      ),
    [payments, displayedSubscription],
  );

  if (
    subscriptionLoading ||
    historyLoading ||
    plansLoading ||
    paymentsLoading
  ) {
    return <SubscriptionSkeleton />;
  }

  if (!displayedSubscription || !currentPlan) {
    return (
      <EmptyState
        title="No Subscription Yet"
        description="Choose a plan to start your subscription and unlock paid features."
        action={<UpgradeButton />}
      />
    );
  }

  if ((subscriptionError && !subscriptionData) || paymentsError) {
    return (
      <ErrorState
        title="Unable to load billing overview"
        description="We could not load your subscription and payment information."
        onRetry={() => {
          void refetchSubscription();
          void refetchPayments();
        }}
      />
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-theme-border bg-theme-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">Current Subscription</h2>

            <SubscriptionStatusBadge status={displayedSubscription.status} />
          </div>

          <p className="mt-2 text-sm text-theme-text-muted">
            Manage your plan, billing status, payment history, and recovery
            actions.
          </p>
        </div>

        <ActionLink to={`${ROUTES.PAYMENT}/history`}>
          Payment history
        </ActionLink>
      </div>

      <SubscriptionSummaryCards subscription={displayedSubscription} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CurrentPlanCard
            plan={currentPlan}
            subscription={displayedSubscription}
          />
        </div>

        <div className="space-y-4">
          <ExpiryAlert
            subscription={displayedSubscription}
            failedPayment={failedPayment}
            onRenew={handleRenew}
            renewing={renewSubscription.isPending || createPayment.isPending}
          />

          <UpgradeButton
            label={
              normalizeSubscriptionStatus(displayedSubscription.status) ===
              "active"
                ? "Upgrade or Downgrade"
                : "Choose a Recovery Plan"
            }
          />

          <SubscriptionActions subscription={displayedSubscription} />

          <ActionLink to={`${ROUTES.SUBSCRIPTION}/history`}>
            View subscription history
          </ActionLink>
        </div>
      </div>

      <div className="rounded-2xl border border-theme-border bg-theme-card p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-lg font-semibold">Payment Summary</h3>

          <p className="text-sm text-theme-text-muted">
            Recent billing activity for the current tenant.
          </p>
        </div>

        <PaymentSummaryCards payments={payments} />
      </div>
    </div>
  );
};
