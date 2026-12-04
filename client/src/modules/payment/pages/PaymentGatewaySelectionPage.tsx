import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useCreatePayment } from "../hooks/useCreatePayment";
import { gatewayOptions } from "../configs/paymentGatewayOptions.config";
import {
  PaymentGateway,
  type PaymentGatewayType,
} from "../types/payment.types";
import type { IPlan } from "@/modules/plan/types/plan.types";
import { usePlan } from "@/modules/plan/hooks/usePlan";
import { useCurrentSubscription } from "@/modules/subscription/hooks/useCurrentSubscription";
import { useCreateSubscription } from "@/modules/subscription/hooks/useCreateSubscription";
import { useChangeSubscriptionPlan } from "@/modules/subscription/hooks/useChangeSubscriptionPlan";
import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ROUTES } from "@/shared/constants/routes";

const isPlanId = (value: string | undefined): value is string => {
  const planId = Number(value);
  return Number.isInteger(planId) && planId > 0;
};

interface PlanSummaryProps {
  plan: IPlan;
}

const PlanSummary = ({ plan }: PlanSummaryProps) => (
  <div className="rounded-2xl border border-theme-info bg-theme-surface p-4">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium tracking-wide text-theme-text-muted">
          Selected plan
        </p>

        <h2 className="mt-1 text-lg font-semibold text-theme-brand">
          {plan.name}
        </h2>

        {plan.description ? (
          <p className="mt-1 text-sm text-theme-text-muted">
            {plan.description}
          </p>
        ) : null}
      </div>

      <div className="text-right">
        <p className="text-xs text-theme-text-muted">Amount</p>
        <p className="mt-1 text-lg font-bold text-theme-brand">
          {plan.currency} {plan.monthlyPrice}
        </p>
      </div>
    </div>

    <div className="mt-4 flex items-center gap-2 text-xs text-theme-text-muted">
      <ShieldCheck className="h-4 w-4 text-theme-success" />
      <span>Your payment will be verified securely by the backend.</span>
    </div>
  </div>
);

export const PaymentGatewaySelectionPage = () => {
  const navigate = useNavigate();
  const { planId: planIdParam } = useParams();
  const planId = isPlanId(planIdParam) ? Number(planIdParam) : 0;

  const {
    data: planData,
    isPending: planLoading,
    isError: planError,
    refetch,
  } = usePlan(planId);
  const { data: currentSubscriptionData } = useCurrentSubscription();
  const createSubscription = useCreateSubscription();
  const createPayment = useCreatePayment();
  const changePlan = useChangeSubscriptionPlan();

  const [selectedGateway, setSelectedGateway] =
    useState<PaymentGatewayType | null>(null);

  const plan = planData?.data;
  const currentSubscriptionId = currentSubscriptionData?.data?.id;
  const isSubmitting =
    createSubscription.isPending ||
    createPayment.isPending ||
    changePlan.isPending;

  const handleContinuePayment = async () => {
    if (isSubmitting || !selectedGateway || !plan) {
      return;
    }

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
        gateway: selectedGateway,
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
          gateway: selectedGateway,
        },
      });
    } catch {
      // Centralized MutationCache handles error feedback.
    }
  };

  if (!isPlanId(planIdParam)) {
    return (
      <ErrorState
        title="Invalid plan"
        description="The selected subscription plan is invalid."
        onRetry={() =>
          navigate(`${ROUTES.SUBSCRIPTION}/upgrade`, { replace: true })
        }
      />
    );
  }

  if (planLoading) {
    return <PageLoader />;
  }

  if (planError || !plan) {
    return (
      <ErrorState
        title="Unable to load plan"
        description="We could not load the selected subscription plan."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <ManagementPage
      title="Choose Payment Method"
      description="Select a payment gateway to continue with your subscription."
    >
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <PlanSummary plan={plan} />

        <div>
          <div className="mb-3">
            <h2 className="font-semibold text-theme-text">
              Select a payment method
            </h2>
            <p className="mt-1 text-sm text-theme-text-muted">
              Choose one of the available payment gateways to continue.
            </p>
          </div>

          <div
            className="grid gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Payment methods"
          >
            {gatewayOptions.map((option) => {
              const isSelected = selectedGateway === option.key;
              const isDisabled = !option.enabled || isSubmitting;

              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-disabled={isDisabled}
                  disabled={isDisabled}
                  onClick={() => {
                    if (option.enabled) {
                      setSelectedGateway(option.key as PaymentGatewayType);
                    }
                  }}
                  className={[
                    "flex min-h-24 items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors duration-200",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-brand",
                    "disabled:cursor-not-allowed",
                    option.accentClassName,
                    isSelected
                      ? "border-theme-brand bg-theme-brand/10 shadow-theme-brand"
                      : "bg-theme-card",
                  ].join(" ")}
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/40 bg-white p-2 shadow-sm">
                    <img
                      src={option.logoSrc}
                      alt={`${option.key} logo`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {option.enabled ? (
                        <Badge size="xs" variant="soft-success">
                          Available
                        </Badge>
                      ) : (
                        <Badge size="xs" variant="soft-error">
                          Coming soon
                        </Badge>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="error"
            onClick={() => navigate(-1)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="pay"
            loading={isSubmitting}
            loadingText="Starting payment..."
            disabled={!selectedGateway || isSubmitting}
            onClick={() => void handleContinuePayment()}
          >
            Continue with{" "}
            {selectedGateway === PaymentGateway.BKASH ? "bKash" : "Payment"}
          </Button>
        </div>
      </div>
    </ManagementPage>
  );
};
