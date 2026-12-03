import { useState } from "react";

import { Table } from "@/shared/components/ui/Table";

import { usePlanFeatureColumns } from "../configs/planFeature.columns";
import { PLAN_FEATURE_MESSAGES } from "../configs/planFeature.messages";
import { usePlanFeatures } from "../hooks/usePlanFeatures";
import type { IPlanFeature } from "../types/planFeature.types";
import { PlanFeatureFormModal } from "./PlanFeatureFormModal";
import { PlanFeatureTableSkeleton } from "./PlanFeatureTableSkeleton";

import { useMemo } from "react";

import { useFeatures } from "@/modules/feature/hooks/useFeatures";
import { usePlans } from "@/modules/plan/hooks/usePlans";

export const PlanFeatureTable = () => {
  const [selectedPlanFeature, setSelectedPlanFeature] =
    useState<IPlanFeature | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);

  const { data, isPending, isError, refetch } = usePlanFeatures();

  const { data: plansData } = usePlans();
  const { data: featuresData } = useFeatures();

  const planMap = useMemo(
    () => new Map((plansData?.data ?? []).map((plan) => [plan.id, plan])),
    [plansData?.data],
  );

  const featureMap = useMemo(
    () =>
      new Map(
        (featuresData?.data ?? []).map((feature) => [feature.id, feature]),
      ),
    [featuresData?.data],
  );

  const planFeatures = data?.data ?? [];

  const handleEdit = (planFeature: IPlanFeature) => {
    setSelectedPlanFeature(planFeature);
    setIsEditOpen(true);
  };

  const columns = usePlanFeatureColumns(handleEdit, {
    planMap,
    featureMap,
  });

  if (isPending) {
    return <PlanFeatureTableSkeleton />;
  }

  return (
    <>
      <Table
        columns={columns}
        data={planFeatures}
        loading={isPending}
        error={isError}
        message={PLAN_FEATURE_MESSAGES}
        refetch={refetch}
      />

      <PlanFeatureFormModal
        isOpen={isEditOpen}
        planFeature={selectedPlanFeature ?? undefined}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedPlanFeature(null);
        }}
      />
    </>
  );
};
