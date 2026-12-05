import { useLocation, useParams } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Badge } from "@/shared/components/ui/Badge";

import { usePayment } from "../hooks/usePayment";
import type { IPayment } from "../types/payment.types";
import { formatDate } from "@/shared/utils/date.utils";

import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import {
  Timeline,
  TimelineItem,
  type TimelineTone,
} from "@/shared/components/ui/Timeline";

export const PaymentDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();

  const tenantId = useCurrentTenantId();
  const statePayment = location.state as IPayment | undefined;

  const { data, isPending, isError, refetch } = usePayment(Number(id));

  const payment =
    data?.data ??
    (statePayment?.tenantId === tenantId ? statePayment : undefined);

  if (isPending && !payment) {
    return <PageLoader />;
  }

  if (isError || !payment) {
    return (
      <ErrorState
        title="Payment Not Found"
        description="Payment details could not be loaded for the current tenant."
        onRetry={() => void refetch()}
      />
    );
  }

  const paymentDetails = [
    {
      key: "amount",
      title: "Amount",
      value: `৳${payment.amount}`,
      tone: "success",
    },
    {
      key: "gateway",
      title: "Gateway",
      value: payment.gateway.toUpperCase(),
      tone: "info",
    },
    {
      key: "transaction",
      title: "Transaction ID",
      value: payment.transactionId ?? "N/A",
      tone: "primary",
    },
    {
      key: "gateway-payment",
      title: "Gateway Payment ID",
      value: payment.gatewayPaymentId ?? "N/A",
      tone: "purple",
    },
    {
      key: "paid-at",
      title: "Paid At",
      value: payment.paidAt ? formatDate(payment.paidAt) : "N/A",
      tone: "success",
    },
    {
      key: "failure",
      title: "Failure Reason",
      value: payment.failureReason ?? "N/A",
      tone: payment.failureReason ? "danger" : "muted",
    },
    {
      key: "subscription",
      title: "Subscription ID",
      value: payment.subscriptionId ?? "N/A",
      tone: "warning",
    },
    {
      key: "created",
      title: "Created At",
      value: formatDate(payment.createdAt),
      tone: "muted",
    },
  ] satisfies {
    key: string;
    title: string;
    value: string | number;
    tone: TimelineTone;
  }[];

  return (
    <ManagementPage
      title="Payment Details"
      description={`Payment #${payment.id} transaction information.`}
      action={
        payment.status.toLowerCase() === "success" && (
          <Badge size="sm" variant="success">
            Payment completed successfully
          </Badge>
        )
      }
    >
      <div className="grid gap-6 md:grid-cols-2 border border-theme-border p-3 md:p-4 rounded-theme-md shadow-theme-md">
        {[paymentDetails.slice(0, 4), paymentDetails.slice(4)].map(
          (items, index) => (
            <Timeline key={index}>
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
      {/* <Timeline className="space-y-5">
        {paymentDetails.map((item) => (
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
      </Timeline> */}
    </ManagementPage>
  );
};
