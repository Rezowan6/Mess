// src/modules/payment/pages/PaymentResultPage.tsx

import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  CreditCard,
  ExternalLink,
  Hash,
  Wallet,
} from "lucide-react";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { Badge } from "@/shared/components/ui/Badge";

import { ROUTES } from "@/shared/constants/routes";
import { paymentResultConfig } from "../configs/paymentResult.config";
import { usePayment } from "../hooks/usePayment";
import { useVerifyPayment } from "../hooks/useVerifyPayment";
import { useCurrentSubscription } from "@/modules/subscription/hooks/useCurrentSubscription";
import { CopyBadge } from "@/shared/components/ui/CopyBadge";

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

  // Success uses success colors. All other statuses use danger colors.
  const theme =
    config.variant === "success"
      ? {
          border: "border-theme-success",
          surface: "bg-theme-success/5",
          icon: "bg-theme-success/10 text-theme-success ring-theme-success/20",
          accent: "text-theme-success",
          badge: "bg-theme-success text-theme-success border-theme-success/20",
          divider: "border-theme-success/15",
          amount: "text-theme-success",
          alert:
            "border-theme-success/20 bg-theme-success/5 text-theme-success",
        }
      : {
          border: "border-theme-danger",
          surface: "bg-theme-danger/5",
          icon: "bg-theme-danger/10 text-theme-danger ring-theme-danger/20",
          accent: "text-theme-danger",
          badge: "bg-theme-danger/10 text-theme-danger border-theme-danger/20",
          divider: "border-theme-danger/15",
          amount: "text-theme-danger",
          alert: "border-theme-danger/20 bg-theme-danger/5 text-theme-danger",
        };

  const formattedAmount = Number.isFinite(Number(payment.amount))
    ? Number(payment.amount).toFixed(2)
    : payment.amount;

  const createdAt = new Date(payment.createdAt);

  const formattedCreatedAt = Number.isNaN(createdAt.getTime())
    ? payment.createdAt
    : createdAt.toLocaleString("en-BD", {
        dateStyle: "medium",
        timeStyle: "short",
      });

  const paidAt = payment.paidAt ? new Date(payment.paidAt) : null;

  const formattedPaidAt =
    paidAt && !Number.isNaN(paidAt.getTime())
      ? paidAt.toLocaleString("en-BD", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : null;

  const formattedStatus =
    status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ");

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
      <div className="flex min-h-[calc(100dvh-15rem)] items-center justify-center px-3 py-6 sm:px-5">
        <div
          className={`relative w-full max-w-2xl overflow-hidden rounded-2xl border bg-theme-card shadow-theme-lg ${theme.border}`}
        >
          {/* Top Accent */}
          <div className={`h-1.5 w-full ${theme.surface}`} />

          <div className="p-5 sm:p-8">
            {/* Status Header */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`flex h-20 w-20 items-center justify-center rounded-full ring-8 ${theme.icon}`}
              >
                <Icon className="h-10 w-10" />
              </div>

              <Badge
                size="sm"
                variant="soft-info"
                className={`mt-6 border ${theme.badge}`}
              >
                {formattedStatus}
              </Badge>

              <h2 className={`mt-4 text-2xl font-bold ${theme.accent}`}>
                {config.title}
              </h2>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-theme-text-muted">
                {config.description}
              </p>
            </div>

            {/* Amount */}
            <div
              className={`mt-8 rounded-2xl border p-5 text-center sm:p-6 ${theme.border} ${theme.surface}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-theme-text-muted">
                Payment Amount
              </p>

              <p
                className={`mt-2 break-all text-3xl font-extrabold tracking-tight sm:text-4xl ${theme.amount}`}
              >
                {formattedAmount}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-theme-border bg-theme-card px-3 py-1 text-xs font-medium text-theme-text-muted">
                  <Wallet className="h-3.5 w-3.5" />
                  {payment.gateway}
                </span>

                <CopyBadge
                  value={payment.id}
                  variant="neutral"
                  size="sm"
                  label="Copy payment ID"
                >
                  Payment ID #{payment.id}
                </CopyBadge>
              </div>
            </div>

            {/* Transaction Details */}
            <div className="mt-8">
              <div className="mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-theme-text-muted" />

                <h3 className="font-semibold text-theme-text">
                  Transaction Details
                </h3>
              </div>

              <div className="overflow-hidden rounded-xl border border-theme-border bg-theme-surface">
                <div className="grid grid-cols-1 divide-y divide-theme-border sm:grid-cols-2 sm:divide-y-0">
                  {/* Payment ID */}
                  <div className="flex min-w-0 items-start gap-3 p-4">
                    <Hash className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">
                        Payment ID
                      </p>
                      <p className="mt-1 break-all text-sm font-semibold text-theme-text">
                        #{payment.id}
                      </p>
                    </div>
                  </div>

                  {/* Gateway */}
                  <div className="flex min-w-0 items-start gap-3 border-theme-border p-4 sm:border-l">
                    <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">
                        Payment Gateway
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-theme-text">
                        {payment.gateway}
                      </p>
                    </div>
                  </div>

                  {/* Created At */}
                  <div className="flex min-w-0 items-start gap-3 border-theme-border p-4 sm:border-t">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">
                        Created At
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-theme-text">
                        {formattedCreatedAt}
                      </p>
                    </div>
                  </div>

                  {/* Paid At */}
                  <div className="flex min-w-0 items-start gap-3 border-theme-border p-4 sm:border-l sm:border-t">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">Paid At</p>
                      <p className="mt-1 break-words text-sm font-semibold text-theme-text">
                        {formattedPaidAt ?? "Not available"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Transaction ID */}
                {payment.transactionId && (
                  <div className="flex min-w-0 items-start gap-3 border-t border-theme-border p-4">
                    <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">
                        Transaction ID
                      </p>
                      <p className="mt-1 break-all text-sm font-semibold text-theme-text">
                        {payment.transactionId}
                      </p>
                    </div>
                  </div>
                )}

                {/* Gateway Payment ID */}
                {payment.gatewayPaymentId && (
                  <div className="flex min-w-0 items-start gap-3 border-t border-theme-border p-4">
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-theme-text-muted" />

                    <div className="min-w-0">
                      <p className="text-xs text-theme-text-muted">
                        Gateway Payment ID
                      </p>
                      <p className="mt-1 break-all text-sm font-semibold text-theme-text">
                        {payment.gatewayPaymentId}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Failure Reason */}
            {payment.failureReason && (
              <div
                className={`mt-5 flex items-start gap-3 rounded-xl border p-4 ${theme.alert}`}
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                <div className="min-w-0">
                  <p className="text-sm font-semibold">Payment Information</p>

                  <p className="mt-1 break-words text-sm leading-relaxed opacity-80">
                    {payment.failureReason}
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div
              className={`mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:flex-wrap sm:justify-center ${theme.divider}`}
            >
              {(status === "failed" || status === "cancelled") && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleRetry}
                  className="w-full sm:w-auto"
                >
                  Try Again
                </Button>
              )}

              {(status === "pending" || status === "processing") && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => verifyPayment.mutate(payment.id)}
                  disabled={verifyPayment.isPending}
                  loading={verifyPayment.isPending}
                  loadingText="Checking..."
                  className="w-full sm:w-auto"
                >
                  Check Payment Status
                </Button>
              )}

              <Button
                type="button"
                variant="success"
                onClick={handleViewPayments}
                className="w-full sm:w-auto"
              >
                View Payments
              </Button>

              <ActionLink to={`${ROUTES.PAYMENT}/${payment.id}`}>
                View Payment Details
              </ActionLink>
            </div>
          </div>
        </div>
      </div>
    </ManagementPage>
  );
};
