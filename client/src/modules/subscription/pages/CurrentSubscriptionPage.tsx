import { usePlans } from "@/modules/plan/hooks/usePlans";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { useMemo } from "react";
import { CurrentPlanCard } from "../components/current/CurrentPlanCard";
import { ExpiryAlert } from "../components/current/ExpiryAlert";
import { SubscriptionActions } from "../components/current/SubscriptionActions";
import { SubscriptionSummaryCards } from "../components/current/SubscriptionSummaryCards";
import { UpgradeButton } from "../components/current/UpgradeButton";
import { SubscriptionSkeleton } from "../components/skeleton/SubscriptionSkeleton";
import { SubscriptionStatusBadge } from "../components/shared/SubscriptionStatusBadge";
import { useCurrentSubscription } from "../hooks/useCurrentSubscription";
import { usePayments } from "@/modules/payment/hooks/usePayments";
import { useTenantSubscriptions } from "../hooks/useTenantSubscriptions";
import { getLatestFailedPayment } from "@/modules/payment/utils/payment.utils";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { ROUTES } from "@/shared/constants/routes";
import { PaymentSummaryCards } from "@/modules/payment/components/PaymentSummaryCards";
import { normalizeSubscriptionStatus } from "../utils/subscription.utils";
import { useCreatePayment } from "@/modules/payment/hooks/useCreatePayment";
import { PaymentGateway } from "@/modules/payment/types/payment.types";
import { useNavigate } from "react-router-dom";
import { useRenewSubscription } from "../hooks/useRenewSubscription";
import { Button } from "@/shared/components/ui/Button";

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

  const pendingSubscription = useMemo(
    () => subscriptions.find((item) => item.status === "pending") ?? null,
    [subscriptions],
  );

  const displayedSubscription = useMemo(() => {
    if (subscription) {
      return subscription;
    }

    if (pendingSubscription) {
      return pendingSubscription;
    }

    return (
      subscriptions.find(
        (item) => item.status === "expired" || item.status === "cancelled",
      ) ?? null
    );
  }, [subscription, pendingSubscription, subscriptions]);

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

  const pendingPayment = useMemo(() => {
    if (!pendingSubscription) {
      return null;
    }

    return (
      payments.find(
        (payment) =>
          payment.subscriptionId === pendingSubscription.id &&
          (payment.status === "pending" || payment.status === "processing"),
      ) ?? null
    );
  }, [payments, pendingSubscription]);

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
        },
      });
    } catch {
      // MutationCache handles centralized feedback.
    }
  };

  const handleResumePendingPayment = async () => {
    if (!pendingSubscription || createPayment.isPending) {
      return;
    }

    try {
      const paymentResponse = await createPayment.mutateAsync({
        subscriptionId: pendingSubscription.id,
        gateway: PaymentGateway.BKASH,
        idempotencyKey: window.crypto.randomUUID(),
      });

      const payment = paymentResponse.data;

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
        },
      });
    } catch {
      // MutationCache handles centralized feedback.
    }
  };

  if (
    subscriptionLoading ||
    historyLoading ||
    plansLoading ||
    paymentsLoading
  ) {
    return <SubscriptionSkeleton />;
  }

  if (pendingSubscription && currentPlan) {
    return (
      <div className="space-y-6">
        <div className="rounded-theme-lg border border-theme-warning bg-theme-warning/10 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold">
                  Complete Your Subscription
                </h2>

                <SubscriptionStatusBadge status="pending" />
              </div>

              <p className="mt-2 text-sm text-theme-text-muted">
                Your {currentPlan.name} subscription request is waiting for
                bKash payment completion.
              </p>
            </div>

            <Button
              type="button"
              variant="pay"
              onClick={() => void handleResumePendingPayment()}
              disabled={createPayment.isPending}
              loading={createPayment.isPending}
            >
              {pendingPayment?.status === "processing"
                ? "Continue Payment"
                : pendingPayment?.status === "pending"
                  ? "Resume bKash Payment"
                  : "Start bKash Payment"}
            </Button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-theme-lg border border-theme-border bg-theme-card p-4">
              <p className="text-xs text-theme-text-muted">Plan</p>
              <p className="mt-1 font-semibold">{currentPlan.name}</p>
            </div>

            <div className="rounded-theme-lg border border-theme-border bg-theme-card p-4">
              <p className="text-xs text-theme-text-muted">Amount</p>
              <p className="mt-1 font-semibold">{pendingSubscription.amount}</p>
            </div>

            <div className="rounded-theme-lg border border-theme-border bg-theme-card p-4">
              <p className="text-xs text-theme-text-muted">Payment status</p>
              <p className="mt-1 font-semibold capitalize">
                {pendingPayment?.status ?? "Not started"}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm text-theme-text-muted">
            A new subscription cannot be created while this request is pending.
            Complete the current payment or cancel it before selecting another
            plan.
          </p>
        </div>

        <div className="rounded-theme-xl border border-theme-border bg-theme-card p-5 sm:p-6">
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
      <div className="flex flex-col gap-3 rounded-theme-xl border border-theme-border bg-theme-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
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

      <div className="rounded-theme-xl border border-theme-border bg-theme-card p-5 sm:p-6">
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
