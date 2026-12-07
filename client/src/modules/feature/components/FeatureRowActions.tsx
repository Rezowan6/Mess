import { PERMISSIONS } from "@/shared/constants/permissions";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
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
      gapClassName="gap-1"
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
        <RecordDeleteMessage
          description="Deactivate this feature? Existing historical subscription records will not be changed."
          details={[
            { label: "Feature", value: feature.name, highlight: true },
            { label: "Status", value: feature.isActive ? "Active" : "Inactive" },
          ]}
        />
      }
    />
  );
};
