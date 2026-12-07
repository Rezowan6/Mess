import type { TableColumn } from "@/shared/components/ui/Table";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { formatDate } from "@/shared/utils/date.utils";

import type { IPlan } from "@/modules/plan/types/plan.types";
import type { IFeature } from "@/modules/feature/types/feature.types";

import { PlanFeatureRowActions } from "../components/PlanFeatureRowActions";
import type { IPlanFeature } from "../types/planFeature.types";
import { Badge } from "@/shared/components/ui/Badge";

export const usePlanFeatureColumns = (
  onEdit: (planFeature: IPlanFeature) => void,
  lookups: {
    planMap: Map<number, IPlan>;
    featureMap: Map<number, IFeature>;
  },
): TableColumn<IPlanFeature>[] => {
  const { can } = useRBAC();

  const columns: TableColumn<IPlanFeature>[] = [
    {
      key: "planId",
      title: "Plan",
      sticky: true,
      render: (planFeature) => {
        const plan = lookups.planMap.get(planFeature.planId);

        return (
          <div>
            <p className="font-medium">
              {plan?.name ?? `Plan #${planFeature.planId}`}
            </p>
            {plan && (
              <p className="text-xs text-theme-text-muted">
                {plan.currency} {plan.monthlyPrice}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "featureId",
      title: "Feature",
      render: (planFeature) => {
        const feature = lookups.featureMap.get(planFeature.featureId);

        return (
          <div>
            <p className="font-medium">
              {feature?.name ?? `Feature #${planFeature.featureId}`}
            </p>
            {feature && (
              <p className="text-xs text-theme-text-muted">{feature.slug}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "value",
      title: "Value",
      render: (planFeature) => {
        const isEnabled = planFeature.value === "true";

        return (
          <Badge size="sm" variant={isEnabled ? "success" : "info"}>
            {planFeature.value || "Not configured"}
          </Badge>
        );
      },
    },
    {
      key: "createdAt",
      title: "Created At",
      hideOnMobile: true,
      render: (planFeature) =>
        formatDate(planFeature.createdAt),
    },
  ];

  if (
    can(PERMISSIONS.PLAN_FEATURE_UPDATE) ||
    can(PERMISSIONS.PLAN_FEATURE_DELETE)
  ) {
    columns.push({
      key: "action",
      title: "Actions",
      className: "w-24",
      render: (planFeature) => (
        <PlanFeatureRowActions planFeature={planFeature} onEdit={onEdit} />
      ),
    });
  }

  return columns;
};
