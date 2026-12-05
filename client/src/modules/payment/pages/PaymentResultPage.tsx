import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, Wallet } from "lucide-react";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { Badge } from "@/shared/components/ui/Badge";
import { CopyBadge } from "@/shared/components/ui/CopyBadge";

import { ROUTES } from "@/shared/constants/routes";
import { paymentResultConfig } from "../configs/paymentResult.config";
import { usePayment } from "../hooks/usePayment";
import { useVerifyPayment } from "../hooks/useVerifyPayment";
import { useCurrentSubscription } from "@/modules/subscription/hooks/useCurrentSubscription";

import type { IPayment } from "../types/payment.types";

import {
  Timeline,
  TimelineItem,
  type TimelineTone,
} from "@/shared/components/ui/Timeline";

interface PaymentResultInfo {
  key: string;
  title: string;
  value: string;
  tone: TimelineTone;
}

const getPaymentResultInfo = (
  payment: IPayment,
  formattedCreatedAt: string,
  formattedPaidAt: string | null,
): PaymentResultInfo[] => [
  {
    key: "created-at",
    title: "Created At",
    value: formattedCreatedAt,
    tone: "muted",
  },
  ...(formattedPaidAt
    ? [
        {
          key: "paid-at",
          title: "Paid At",
          value: formattedPaidAt,
          tone: "success" as const,
        },
      ]
    : []),
  ...(payment.transactionId
    ? [
        {
          key: "transaction-id",
          title: "Transaction ID",
          value: payment.transactionId,
          tone: "info" as const,
        },
      ]
    : []),
  ...(payment.gatewayPaymentId
    ? [
        {
          key: "gateway-payment-id",
          title: "Gateway Payment ID",
          value: payment.gatewayPaymentId,
          tone: "purple" as const,
        },
      ]
    : []),
];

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

  const isSuccess = config.variant === "success";

  const theme = isSuccess
    ? {
        border: "border-theme-success",
        surface: "bg-theme-success/5",
        accent: "text-theme-success",
        divider: "border-theme-success/15",
        amount: "text-theme-success",
        alert: "border-theme-success/20 bg-theme-success/5 text-theme-success",
      }
    : {
        border: "border-theme-danger",
        surface: "bg-theme-danger/5",
        accent: "text-theme-danger",
        divider: "border-theme-danger/15",
        amount: "text-theme-danger",
        alert: "border-theme-danger/20 bg-theme-danger/5 text-theme-danger",
      };

  const formattedAmount = Number.isFinite(Number(payment.amount))
    ? Number(payment.amount).toFixed(2)
    : payment.amount;

  const formatDateTime = (value: string) => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString("en-BD", {
          dateStyle: "medium",
          timeStyle: "short",
        });
  };

  const formattedCreatedAt = formatDateTime(payment.createdAt);

  const formattedPaidAt = payment.paidAt
    ? formatDateTime(payment.paidAt)
    : null;

  const formattedStatus =
    status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ");

  const paymentInfo = getPaymentResultInfo(
    payment,
    formattedCreatedAt,
    formattedPaidAt,
  );

  // Distribute items evenly between two columns.
  const timelineColumns = [
    paymentInfo.filter((_, index) => index % 2 === 0),
    paymentInfo.filter((_, index) => index % 2 !== 0),
  ];

  const handleViewPayments = () => {
    navigate(ROUTES.PAYMENT, { replace: true });
  };

  const handleRetry = () => {
    navigate(ROUTES.SUBSCRIPTION, { replace: true });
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
              <Badge
                size="sm"
                variant={isSuccess ? "soft-success" : "soft-error"}
              >
                {formattedStatus}
              </Badge>

              <h2 className={`mt-3 text-2xl font-bold ${theme.accent}`}>
                {config.title}
              </h2>

              <p className="mt-2 max-w-md text-sm leading-relaxed text-theme-text-muted">
                {config.description}
              </p>
            </div>

            {/* Amount */}
            <div
              className={`mt-7 rounded-2xl border p-5 text-center sm:p-6 ${theme.border} ${theme.surface}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-theme-text-muted">
                Payment Amount
              </p>

              <p
                className={`mt-2 break-all text-3xl font-extrabold tracking-tight sm:text-4xl ${theme.amount}`}
              >
                ৳{formattedAmount}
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
            {paymentInfo.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-5 text-base font-semibold text-theme-text">
                  Transaction Details
                </h3>

                <div className="grid gap-5 md:grid-cols-2">
                  {timelineColumns.map(
                    (items, index) =>
                      items.length > 0 && (
                        <Timeline key={index} className="space-y-5">
                          {items.map((item) => (
                            <TimelineItem key={item.key} tone={item.tone}>
                              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                <p className="text-sm font-medium text-theme-text-muted">
                                  {item.title}
                                </p>

                                <p className="text-sm font-semibold text-theme-text wrap-break-word">
                                  {item.value}
                                </p>
                              </div>
                            </TimelineItem>
                          ))}
                        </Timeline>
                      ),
                  )}
                </div>
              </div>
            )}

            {/* Failure Reason */}
            {payment.failureReason && (
              <div
                className={`mt-6 flex items-start gap-2.5 rounded-xl border p-4 ${theme.alert}`}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <div className="min-w-0">
                  <p className="text-sm font-semibold">Payment Information</p>

                  <p className="mt-1 wrap-break-word text-sm leading-relaxed opacity-80">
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
