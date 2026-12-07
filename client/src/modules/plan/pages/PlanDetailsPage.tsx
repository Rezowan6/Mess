import { useParams } from "react-router-dom";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { PageLoader } from "@/shared/components/feedback/PageLoader";

import { PlanCard } from "../components/PlanCard";
import { usePlan } from "../hooks/usePlan";

export const PlanDetailsPage = () => {
  const { id } = useParams<{ id: string }>();

  const { data, isPending } = usePlan(Number(id));

  if (isPending) {
    return <PageLoader />;
  }

  const plan = data?.data;

  if (!plan) {
    return (
      <EmptyState
        title="Plan not found"
        description="The requested subscription plan could not be found."
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PlanCard plan={plan} />
    </div>
  );
};
