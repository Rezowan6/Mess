import { Edit, Trash2 } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useDeletePlanFeature } from "../hooks/useDeletePlanFeature";
import type { IPlanFeature } from "../types/planFeature.types";
import { PERMISSIONS } from "@/shared/constants/permissions";

interface Props {
  planFeature: IPlanFeature;
  onEdit: (planFeature: IPlanFeature) => void;
}

export const PlanFeatureRowActions = ({ planFeature, onEdit }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);

  const deleteMutation = useDeletePlanFeature();

  return (
    <div className="flex items-center gap-1">
      <Button
        unstyled
        aria-label="Edit plan feature value"
        title="Edit feature value"
        leftIcon={<Edit size={16} />}
        onClick={() => onEdit(planFeature)}
        permission={PERMISSIONS.PLAN_FEATURE_UPDATE}
      />

      <Button
        unstyled
        aria-label="Remove feature from plan"
        title="Remove feature from plan"
        leftIcon={<Trash2 size={16} />}
        onClick={() =>
          openConfirm({
            title: "Remove Feature from Plan",
            message: (
              <>
                Are you sure you want to remove this feature assignment?
                <p className="mt-2 text-sm text-theme-text-muted">
                  This changes future entitlement resolution only. Historical
                  subscription data will not be rewritten.
                </p>
              </>
            ),
            onConfirm: async () => {
              try {
                await deleteMutation.mutateAsync(planFeature.id);
              } catch {
                // Error toast is handled by the mutation hook.
              }
            },
          })
        }
        permission={PERMISSIONS.PLAN_FEATURE_DELETE}
      />
    </div>
  );
};
