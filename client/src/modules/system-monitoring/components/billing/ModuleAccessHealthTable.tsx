import { useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table, type TableColumn } from "@/shared/components/ui/Table";

import { createIdempotencyKey } from "../../configs/billing/billingStatus.config";
import { useRecheckModuleAccess } from "../../hooks/billing/useRecheckModuleAccess";
import { useTenantModuleAccessHealth } from "../../hooks/billing/useTenantModuleAccessHealth";
import type { ModuleEntitlementDiagnostic } from "../../types/billingMonitoring.types";
import { BillingActionConfirmModal } from "./BillingActionConfirmModal";

const columns: TableColumn<ModuleEntitlementDiagnostic>[] = [
  {
    key: "moduleKey",
    title: "Module",
    sticky: true,
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-theme-text">
          {row.displayName || row.moduleKey}
        </p>
        <p className="truncate font-mono text-[11px] text-theme-text-muted">
          {row.moduleKey}
        </p>
      </div>
    ),
  },
  {
    key: "configMode",
    title: "Config",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-sm text-theme-text-secondary">{row.configMode}</span>
    ),
  },
  {
    key: "entitlementKey",
    title: "Entitlement",
    hideOnMobile: true,
    render: (row) => (
      <span className="font-mono text-xs text-theme-text-secondary">
        {row.entitlementKey}
        {row.isAlwaysFree ? " · free" : ""}
      </span>
    ),
  },
  {
    key: "subscriptionStatus",
    title: "Subscription",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-sm text-theme-text-secondary">
        {row.subscriptionStatus ?? "—"}
      </span>
    ),
  },
  {
    key: "hasAccess",
    title: "Effective",
    align: "center",
    render: (row) => (
      <div className="flex flex-col items-center gap-1">
        <Badge variant={row.hasAccess ? "success" : "error"} size="sm">
          {row.hasAccess ? "Allowed" : "Blocked"}
        </Badge>
        {!row.planFeatureMatched && !row.isAlwaysFree ? (
          <Badge variant="warning" size="xs">
            Feature miss
          </Badge>
        ) : null}
      </div>
    ),
  },
  {
    key: "denialReason",
    title: "Reason",
    hideOnMobile: true,
    render: (row) => (
      <span className="text-xs text-theme-text-muted">
        {row.denialReason ?? "—"}
      </span>
    ),
  },
];

export const ModuleAccessHealthTable = () => {
  const [tenantId, setTenantId] = useState("");
  const [activeTenantId, setActiveTenantId] = useState<string | undefined>();
  const [showRecheck, setShowRecheck] = useState(false);

  const { data, isPending, isError, isFetching, refetch } =
    useTenantModuleAccessHealth(activeTenantId);
  const recheckMutation = useRecheckModuleAccess();

  const canRecheck = data?.allowedActions?.includes("recheck") ?? false;

  const handleLoad = () => {
    const id = tenantId.trim();
    if (!id) return;
    setActiveTenantId(id);
  };

  const handleRecheck = (reason: string) => {
    if (!activeTenantId) return;
    recheckMutation.mutate(
      {
        tenantId: activeTenantId,
        payload: {
          reason,
          idempotencyKey: createIdempotencyKey(
            `recheck-access-${activeTenantId}`,
          ),
        },
      },
      {
        onSuccess: () => {
          setShowRecheck(false);
          void refetch();
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <SearchInput
            value={tenantId}
            onChange={setTenantId}
            placeholder="Enter tenant ID to inspect module access…"
          />
        </div>
        <Button type="button" variant="primary" onClick={handleLoad}>
          Load health
        </Button>
        {activeTenantId && canRecheck ? (
          <Button
            type="button"
            variant="accent"
            onClick={() => setShowRecheck(true)}
            disabled={recheckMutation.isPending}
          >
            Recheck access
          </Button>
        ) : null}
      </div>

      {!activeTenantId ? (
        <EmptyState
          title="Select a tenant"
          description="Enter a tenant ID to load effective module access diagnostics from the server."
        />
      ) : null}

      {activeTenantId && isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-10 rounded-theme-sm" />
          <Skeleton className="h-48 rounded-theme-sm" />
        </div>
      ) : null}

      {activeTenantId && isError && !data ? (
        <ErrorState
          title="Failed to load module access"
          description="Tenant module access health could not be loaded."
          onRetry={() => void refetch()}
        />
      ) : null}

      {data ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-theme-text">
              <span className="font-medium">{data.tenantName}</span>
              <span className="ml-2 font-mono text-xs text-theme-text-muted">
                {data.tenantId}
              </span>
            </p>
            {isFetching ? (
              <span className="text-xs text-theme-text-muted">Refreshing…</span>
            ) : null}
          </div>

          {data.modules.length === 0 ? (
            <EmptyState
              title="No module diagnostics"
              description="Server returned an empty module access list for this tenant."
            />
          ) : (
            <Table columns={columns} data={data.modules} />
          )}
        </div>
      ) : null}

      <BillingActionConfirmModal
        isOpen={showRecheck}
        title="Recheck module access"
        description="Recompute effective module access from current plan features and subscription state. Configuration changes still require existing Module Access / Plan Feature screens."
        confirmLabel="Queue recheck"
        isLoading={recheckMutation.isPending}
        onClose={() => setShowRecheck(false)}
        onConfirm={handleRecheck}
      />
    </div>
  );
};
