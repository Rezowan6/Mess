// src/modules/payment/pages/PaymentResultPage.tsx

import { useNavigate, useParams } from "react-router-dom";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { ROUTES } from "@/shared/constants/routes";
import { paymentResultConfig } from "../configs/paymentResult.config";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { usePayment } from "../hooks/usePayment";

import { useEffect } from "react";
import { useCurrentSubscription } from "@/modules/subscription/hooks/useCurrentSubscription";
import { useVerifyPayment } from "../hooks/useVerifyPayment";

export const PaymentResultPage = () => {
  const navigate = useNavigate();
  const { paymentId: paymentIdParam } = useParams();
  const paymentId = Number(paymentIdParam);

  const { data, isPending, isError, refetch } = usePayment(paymentId);
  const verifyPayment = useVerifyPayment();

  const { refetch: refetchSubscription } = useCurrentSubscription();

  useEffect(() => {
    if (data?.data.status === "success") {
      void refetchSubscription();
    }
  }, [data?.data.status, refetchSubscription]);

  if (isPending) {
    return <PageLoader />;
  }

  if (isError || !data?.data) {
    return (
      <ErrorState
        title="Unable to load payment status"
        description="The payment status could not be loaded from the server."
        onRetry={() => void refetch()}
      />
    );
  }

  const payment = data.data;
  const status = payment.status;
  const config = paymentResultConfig[status];
  const Icon = config.icon;

  const handleViewPayments = () => {
    navigate(ROUTES.PAYMENT, {
      replace: true,
    });
  };

  const handleRetry = () => {
    navigate(ROUTES.SUBSCRIPTION, {
      replace: true,
    });
  };

  return (
    <ManagementPage
      title="Payment Result"
      description="Payment transaction status"
    >
      <div className="flex min-h-100 items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-info bg-success/10 p-8 text-center shadow-sm">
          <div
            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${
              config.variant === "success"
                ? "bg-success/10 text-success"
                : config.variant === "error"
                  ? "bg-error/10 text-error"
                  : config.variant === "warning"
                    ? "bg-warning/10 text-warning"
                    : config.variant === "neutral"
                      ? "bg-base-200 text-base-content"
                      : "bg-info/10 text-info"
            }`}
          >
            <Icon className="h-10 w-10" />
          </div>

          <h2 className="mt-6 text-2xl font-bold">{config.title}</h2>

          <p className="mt-3 text-sm opacity-70">{config.description}</p>

          <div className="mt-5 rounded-theme-lg bg-theme-text-mutate p-3 text-sm">
            Payment ID: <span className="font-semibold">#{payment.id}</span>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {status === "failed" || status === "cancelled" ? (
              <Button type="button" variant="primary" onClick={handleRetry}>
                Try Again
              </Button>
            ) : null}

            {status === "pending" || status === "processing" ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => verifyPayment.mutate(payment.id)}
                disabled={verifyPayment.isPending}
              >
                {verifyPayment.isPending
                  ? "Checking..."
                  : "Check Payment Status"}
              </Button>
            ) : null}

            <Button variant="success" onClick={handleViewPayments}>
              View Payments
            </Button>

            <ActionLink to={`${ROUTES.PAYMENT}/${payment.id}`}>
              View Payment Details
            </ActionLink>
          </div>
        </div>
      </div>
    </ManagementPage>
  );
};
