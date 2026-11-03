import { useMemo, useState } from "react";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { AuditLogDetailsModal } from "../components/AuditLogDetailsModal";
import { AuditLogFilters, type AuditLogFilterState } from "../components/AuditLogFilters";
import { AuditLogTable } from "../components/AuditLogTable";
import { useAuditLogs } from "../hooks/useAuditLogs";
import type { IAuditLogRecord } from "../types/auditLog.types";

const baseFilters: AuditLogFilterState = {
  page: 1,
  limit: 20,
  sortOrder: "DESC",
};

export const AuditLogPage = () => {
  const [filters, setFilters] = useState<AuditLogFilterState>(baseFilters);
  const [selectedRecord, setSelectedRecord] = useState<IAuditLogRecord | null>(null);

  const queryParams = useMemo(() => {
    const params: Record<string, string | number | undefined> = {
      page: filters.page,
      limit: filters.limit,
      sortOrder: filters.sortOrder,
    };

    if (filters.actorId) {
      params.actorId = filters.actorId;
    }

    if (filters.action) {
      params.action = filters.action;
    }

    if (filters.entityType) {
      params.entityType = filters.entityType;
    }

    if (filters.entityId) {
      params.entityId = filters.entityId;
    }

    if (filters.startDate) {
      params.startDate = filters.startDate;
    }

    if (filters.endDate) {
      params.endDate = filters.endDate;
    }

    return params;
  }, [filters]);

  const { data, isLoading, isError, refetch } = useAuditLogs(queryParams);

  const records = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  const handleFilterChange = (next: Partial<AuditLogFilterState>) => {
    setFilters((current) => ({
      ...current,
      ...next,
    }));
  };

  const handleReset = () => {
    setFilters(baseFilters);
  };

  return (
    <PermissionGuard permission={PERMISSIONS.AUDIT_LOG_VIEW}>
      <ManagementPage
        title="Audit Log"
        description="View tenant-level audit events and administrative changes."
      >
        <div className="space-y-4">
          <AuditLogFilters
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleReset}
          />

          {isLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg" />
            </div>
          ) : isError ? (
            <div className="space-y-3 rounded-theme-xl border border-theme-border bg-theme-surface p-6 text-center">
              <p className="text-error">Failed to load audit logs.</p>
              <Button variant="outline" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <AuditLogTable
              records={records}
              page={filters.page}
              totalPages={totalPages}
              onPageChange={(page) =>
                setFilters((current) => ({
                  ...current,
                  page,
                }))
              }
              onSelect={setSelectedRecord}
            />
          )}
        </div>
      </ManagementPage>

      <AuditLogDetailsModal
        record={selectedRecord}
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
      />
    </PermissionGuard>
  );
};
