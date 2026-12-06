import { Badge } from "@/shared/components/ui/Badge";
import { Modal } from "@/shared/components/ui/Modal";
import { ModuleAccessModeBadge } from "./ModuleAccessModeBadge";

import type { IModuleAccessConfig } from "../types/moduleAccess.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config?: IModuleAccessConfig | null;
}

export const ModuleAccessDetailsModal = ({ isOpen, onClose, config }: Props) => {
  if (!config) {
    return null;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={config.displayName}
      size="md"
    >
      <div className="space-y-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Module Key</dt>
            <dd className="mt-1 font-mono text-sm text-theme-text">{config.moduleKey}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Access Mode</dt>
            <dd className="mt-1">
              <ModuleAccessModeBadge mode={config.accessMode} alwaysFree={config.alwaysFree} />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Entitlement Key</dt>
            <dd className="mt-1 font-mono text-sm text-theme-text">
              {config.entitlementKey ?? <span className="text-theme-text-muted">— (uses moduleKey)</span>}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Always Free</dt>
            <dd className="mt-1">
              <Badge
                variant={config.alwaysFree ? "soft-success" : "soft-secondary"}
                size="sm"
              >
                {config.alwaysFree ? "Yes" : "No"}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Active Status</dt>
            <dd className="mt-1">
              <Badge
                variant={config.isActive ? "soft-success" : "soft-secondary"}
                size="sm"
              >
                {config.isActive ? "Active" : "Inactive"}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-theme-text-muted">Configuration ID</dt>
            <dd className="mt-1 font-mono text-sm text-theme-text">{config.id}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-theme-text-muted">Created At</dt>
            <dd className="mt-1 text-sm text-theme-text">
              {new Date(config.createdAt).toLocaleString()}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-theme-text-muted">Updated At</dt>
            <dd className="mt-1 text-sm text-theme-text">
              {new Date(config.updatedAt).toLocaleString()}
            </dd>
          </div>
        </dl>

        {config.alwaysFree && (
          <div className="rounded-theme-lg border border-theme-warning/30 bg-theme-warning-soft p-4 text-sm text-theme-warning">
            <p className="font-medium">Always Free Module</p>
            <p className="mt-1">
              This module is permanently locked to <strong>FREE</strong> mode and cannot be
              changed to PAID through the API or UI.
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-theme-border">
          <p className="text-xs text-theme-text-muted">
            Changing the access mode affects module availability for all tenants. A FREE module
            requires no subscription entitlement. A PAID module requires an active subscription
            with a matching plan feature (entitlement key: <strong>{config.entitlementKey ?? config.moduleKey}</strong>).
          </p>
        </div>
      </div>
    </Modal>
  );
};