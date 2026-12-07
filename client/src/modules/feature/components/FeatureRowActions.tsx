import { PERMISSIONS } from "@/shared/constants/permissions";
import { RecordActions } from "@/shared/data-display/RecordActions";

import { useDeleteFeature } from "../hooks/useDeleteFeature";
import type { IFeature } from "../types/feature.types";

interface Props {
  feature: IFeature;
  onEdit: (feature: IFeature) => void;
}

export const FeatureRowActions = ({ feature, onEdit }: Props) => {
  const deleteMutation = useDeleteFeature();

  return (
    <RecordActions
      updatePermission={PERMISSIONS.FEATURE_UPDATE}
      deletePermission={PERMISSIONS.FEATURE_DELETE}
      editLabel={`Edit ${feature.name}`}
      deleteLabel={`Deactivate ${feature.name}`}
      onEdit={() => onEdit(feature)}
      onDelete={async () => {
        try {
          await deleteMutation.mutateAsync(feature.id);
        } catch {
          // MutationCache reports the failure to the user.
        }
      }}
      deleteTitle="Deactivate Feature"
      deleteMessage={
        <>
          Are you sure you want to deactivate{" "}
          <strong className="text-theme-success">{feature.name}</strong>?
          <p className="mt-2 text-sm text-theme-text-muted">
            Existing historical subscription records will not be changed.
          </p>
        </>
      }
    />
  );
};
