import { Table } from "@/shared/components/ui/Table";
import { useState } from "react";

import { useModuleAccessConfigs } from "../hooks/useModuleAccessConfigs";
import type { IModuleAccessConfig } from "../types/moduleAccess.types";
import { ModuleAccessRowActions } from "./ModuleAccessRowActions";
import { ModuleAccessDetailsModal } from "./ModuleAccessDetailsModal";
import { MODULE_ACCESS_MESSAGES } from "../configs/moduleAccess.messages";
import { ModuleAccessModeBadge } from "./ModuleAccessModeBadge";
import { Badge } from "@/shared/components/ui/Badge";

interface ModuleAccessRow extends IModuleAccessConfig {
  actions: React.ReactNode;
}

export const ModuleAccessTable = () => {
  const [selectedConfig, setSelectedConfig] =
    useState<IModuleAccessConfig | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const { data, isPending, isError, refetch } = useModuleAccessConfigs();

  const rows: ModuleAccessRow[] = (data?.data ?? []).map((config) => ({
    ...config,
    actions: <ModuleAccessRowActions config={config} />,
  }));

  const columns = [
    {
      key: "displayName",
      title: "Display Name",
      sticky: true,
      render: (_row: ModuleAccessRow) => _row.displayName,
    },
    {
      key: "moduleKey",
      title: "Module Key",
      hideOnMobile: true,
      render: (_row: ModuleAccessRow) => (
        <span className="font-mono text-sm">{_row.moduleKey}</span>
      ),
    },
    {
      key: "accessMode",
      title: "Access Mode",
      align: "center" as const,
      render: (_row: ModuleAccessRow) => (
        <ModuleAccessModeBadge
          mode={_row.accessMode}
          alwaysFree={_row.alwaysFree}
        />
      ),
    },
    {
      key: "entitlementKey",
      title: "Entitlement Key",
      render: (_row: ModuleAccessRow) =>
        _row.entitlementKey ? (
          <span className="font-mono text-sm">{_row.entitlementKey}</span>
        ) : (
          <span className="text-theme-text-muted font-mono text-sm">
            — (uses moduleKey)
          </span>
        ),
    },
    {
      key: "alwaysFree",
      title: "Always Free",
      align: "center" as const,
      render: (_row: ModuleAccessRow) => (
        <Badge
          size="sm"
          variant={_row.alwaysFree ? "soft-success" : "soft-secondary"}
        >
          {_row.alwaysFree ? "🔓 Yes" : "No"}
        </Badge>
      ),
    },
    {
      key: "isActive",
      title: "Status",
      align: "center" as const,
      render: (_row: ModuleAccessRow) => (
        <Badge size="sm" variant={_row.isActive ? "success" : "warning"}>
          {_row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      title: "Actions",
      align: "center" as const,
      className: "w-[96px]",
      render: (_row: ModuleAccessRow) => _row.actions,
    },
  ];

  return (
    <>
      <Table
        columns={columns}
        data={rows}
        loading={isPending}
        error={isError}
        message={MODULE_ACCESS_MESSAGES}
        refetch={refetch}
        stickyHeader
        action={
          <div className="flex items-center gap-2">
            <span className="text-xs text-theme-text-muted">
              {rows.length} module{rows.length !== 1 ? "s" : ""}
            </span>
          </div>
        }
      />

      <ModuleAccessDetailsModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedConfig(null);
        }}
        config={selectedConfig}
      />
    </>
  );
};
