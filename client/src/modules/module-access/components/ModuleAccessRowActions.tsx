import { Lock, Unlock } from "lucide-react";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { Button } from "@/shared/components/ui/Button";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useUpdateModuleAccessMode } from "../hooks/useUpdateModuleAccessMode";
import type { IModuleAccessConfig } from "../types/moduleAccess.types";

interface Props {
  config: IModuleAccessConfig;
}

export const ModuleAccessRowActions = ({ config }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);

  const updateMutation = useUpdateModuleAccessMode();

  const isPending = updateMutation.isPending;

  const handleChangeMode = () => {
    const newMode = config.accessMode === "FREE" ? "PAID" : "FREE";

    if (config.alwaysFree && newMode === "PAID") {
      return;
    }

    openConfirm({
      title: `Change ${config.displayName} to ${newMode}`,
      message: (
        <RecordDeleteMessage
          description="Change this module's access mode? This global setting affects all tenants and is reflected in subscription access snapshots after the next refetch."
          warning="This change takes effect immediately and can be changed again later."
          details={[
            { label: "Module", value: config.displayName, highlight: true },
            { label: "Current access", value: config.accessMode },
            { label: "New access", value: newMode },
          ]}
        />
      ),
      confirmText: `Change to ${newMode}`,
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          await updateMutation.mutateAsync({
            moduleKey: config.moduleKey,
            payload: { accessMode: newMode },
          });
        } catch {
          // Mutation error handled by hook/toast
        }
      },
    });
  };

  if (config.alwaysFree) {
    return (
      <div className="flex items-center gap-1">
        <Button
          unstyled
          aria-label={`View ${config.displayName} (always free)`}
          title={`View ${config.displayName} (always free)`}
          leftIcon={<Unlock size={16} />}
          onClick={handleChangeMode}
          disabled={true}
          permission={PERMISSIONS.SYSTEM_MANAGE}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        unstyled
        aria-label={`Change ${config.displayName} access mode`}
        title={`Change ${config.displayName} from ${config.accessMode}`}
        leftIcon={
          config.accessMode === "FREE" ? <Lock size={16} /> : <Unlock size={16} />
        }
        onClick={handleChangeMode}
        disabled={isPending}
        loading={isPending}
        loadingText="Updating..."
        permission={PERMISSIONS.SYSTEM_MANAGE}
      />
    </div>
  );
};