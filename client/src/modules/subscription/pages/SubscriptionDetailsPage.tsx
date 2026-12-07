import { useLocation, useParams } from "react-router-dom";

import { BackButton } from "@/shared/components/ui/BackButton";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PlanInfoCard } from "../components/details/PlanInfoCard";
import { SubscriptionInfoCard } from "../components/details/SubscriptionInfoCard";
import { useSubscriptionById } from "../hooks/useSubscriptionById";
import { PaymentHistoryTable } from "../components/history/PaymentHistoryTable";

import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import type { ISubscription } from "../types/subscription.types";

export const SubscriptionDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();

  const tenantId = useCurrentTenantId();
  const stateSubscription = location.state as ISubscription | undefined;

  const { data, isPending, isError, refetch } = useSubscriptionById(Number(id));

  const subscription =
    data?.data ??
    (stateSubscription?.tenantId === tenantId ? stateSubscription : undefined);

  if (isPending && !subscription) {
    return <PageLoader />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to Load Subscription"
        description="Subscription details could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!subscription) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <p className="text-sm text-theme-text-muted">Subscription not found.</p>

        <BackButton />
      </div>
    );
  }

  return (
    <ManagementPage
      titleClassName="text-theme-success"
      title={`${subscription.plan?.name ?? "Subscription"} Details`}
      description={`View details of subscription #${subscription.id}.`}
    >
      <div className="grid gap-5 grid-cols-1 md:grid-cols-2">
        <SubscriptionInfoCard subscription={subscription} />

        <PlanInfoCard subscription={subscription} />

        <div className="md:col-span-2">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Payment History</h2>
            <p className="text-sm text-theme-text-muted">
              Payments linked to this subscription.
            </p>
          </div>

          <PaymentHistoryTable subscriptionId={subscription.id} />
        </div>
      </div>
    </ManagementPage>
  );
};
