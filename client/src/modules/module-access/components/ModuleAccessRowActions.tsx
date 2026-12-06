import { Lock, Unlock } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useUpdateModuleAccessMode } from "../hooks/useUpdateModuleAccessMode";
import type { IModuleAccessConfig } from "../types/moduleAccess.types";
import { PERMISSIONS } from "@/shared/constants/permissions";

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
        <>
          <p>
            Are you sure you want to change <strong>{config.displayName}</strong> from
            <strong className="text-theme-brand">{config.accessMode}</strong> to
            <strong className="text-theme-brand">{newMode}</strong>?
          </p>
          <p className="mt-2 text-sm text-theme-text-muted">
            This is a global configuration change. It will affect module access for all
            tenants. The change is immediate and will be reflected in subscription access
            snapshots after the next refetch.
          </p>
          {config.alwaysFree && (
            <p className="mt-2 text-sm text-theme-danger">
              This module is marked as always free and cannot be changed to PAID.
            </p>
          )}
        </>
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