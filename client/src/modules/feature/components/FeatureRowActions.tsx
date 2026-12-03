import { Edit, Trash2 } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useDeleteFeature } from "../hooks/useDeleteFeature";
import type { IFeature } from "../types/feature.types";
import { PERMISSIONS } from "@/shared/constants/permissions";

interface Props {
  feature: IFeature;
  onEdit: (feature: IFeature) => void;
}

export const FeatureRowActions = ({ feature, onEdit }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);

  const deleteMutation = useDeleteFeature();

  return (
    <div className="flex items-center gap-1">
      <Button
        unstyled
        aria-label={`Edit ${feature.name}`}
        title={`Edit ${feature.name}`}
        leftIcon={<Edit size={16} />}
        onClick={() => onEdit(feature)}
        permission={PERMISSIONS.FEATURE_UPDATE}
      />

      <Button
        unstyled
        aria-label={`Deactivate ${feature.name}`}
        title={`Deactivate ${feature.name}`}
        leftIcon={<Trash2 size={16} />}
        onClick={() =>
          openConfirm({
            title: "Deactivate Feature",
            message: (
              <>
                Are you sure you want to deactivate{" "}
                <strong className="text-success">{feature.name}</strong>?
                <p className="mt-2 text-sm text-theme-text-muted">
                  Existing historical subscription records will not be changed.
                </p>
              </>
            ),
            onConfirm: async () => {
              try {
                await deleteMutation.mutateAsync(feature.id);
              } catch {
                // The mutation error is handled by the mutation hook/toast.
              }
            },
          })
        }
        permission={PERMISSIONS.FEATURE_DELETE}
      />
    </div>
  );
};
