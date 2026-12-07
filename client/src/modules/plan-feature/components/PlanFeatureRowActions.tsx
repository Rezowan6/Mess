import { PERMISSIONS } from "@/shared/constants/permissions";
import { RecordActions } from "@/shared/data-display/RecordActions";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";

import { useDeletePlanFeature } from "../hooks/useDeletePlanFeature";
import type { IPlanFeature } from "../types/planFeature.types";

interface Props {
  planFeature: IPlanFeature;
  onEdit: (planFeature: IPlanFeature) => void;
}

export const PlanFeatureRowActions = ({ planFeature, onEdit }: Props) => {
  const deleteMutation = useDeletePlanFeature();

  return (
    <RecordActions
      updatePermission={PERMISSIONS.PLAN_FEATURE_UPDATE}
      deletePermission={PERMISSIONS.PLAN_FEATURE_DELETE}
      editLabel="Edit plan feature value"
      deleteLabel="Remove feature from plan"
      gapClassName="gap-1"
      onEdit={() => onEdit(planFeature)}
      onDelete={async () => {
        try {
          await deleteMutation.mutateAsync(planFeature.id);
        } catch {
          // MutationCache reports the failure to the user.
        }
      }}
      deleteTitle="Remove Feature from Plan"
      deleteMessage={
        <RecordDeleteMessage
          description="Remove this feature assignment? This affects future entitlement resolution only; historical subscription data will not be rewritten."
          details={[
            { label: "Plan ID", value: planFeature.planId },
            { label: "Feature ID", value: planFeature.featureId, highlight: true },
          ]}
        />
      }
    />
  );
};
