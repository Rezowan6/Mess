import { Eye } from "lucide-react";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { Button } from "@/shared/components/ui/Button";
import { RecordActions } from "@/shared/data-display/RecordActions";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { ROUTES } from "@/shared/constants/routes";
import { useNavigate } from "react-router-dom";

import { useDeletePlan } from "../hooks/useDeletePlan";
import type { IPlan } from "../types/plan.types";

interface Props {
  plan: IPlan;
  onEdit: (plan: IPlan) => void;
}

export const PlanRowActions = ({ plan, onEdit }: Props) => {
  const navigate = useNavigate();
  const deleteMutation = useDeletePlan();

  return (
    <RecordActions
      updatePermission={PERMISSIONS.PLAN_UPDATE}
      deletePermission={PERMISSIONS.PLAN_DELETE}
      editLabel={`Edit ${plan.name}`}
      deleteLabel={`Delete ${plan.name}`}
      gapClassName="gap-1"
      leading={
        <Button
          unstyled
          aria-label={`View ${plan.name}`}
          title={`View ${plan.name}`}
          leftIcon={<Eye size={16} />}
          onClick={() => navigate(`${ROUTES.PLANS}/${plan.id}`)}
        />
      }
      onEdit={() => onEdit(plan)}
      onDelete={async () => {
        try {
          await deleteMutation.mutateAsync(plan.id);
        } catch {
          // MutationCache reports the failure to the user.
        }
      }}
      deleteTitle="Delete Plan"
      deleteMessage={
        <RecordDeleteMessage
          description="Are you sure you want to delete this plan?"
          details={[
            { label: "Plan", value: plan.name, highlight: true },
            { label: "Slug", value: plan.slug },
          ]}
        />
      }
    />
  );
};
