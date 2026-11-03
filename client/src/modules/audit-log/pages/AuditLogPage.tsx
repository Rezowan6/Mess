import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";
import { cn } from "@/shared/utils/cn";

import { AuditLogDetailsModal } from "../components/AuditLogDetailsModal";
import { AuditLogFilters } from "../components/AuditLogFilters";
import { AuditLogTable } from "../components/AuditLogTable";
import { DEFAULT_AUDIT_LOG_FILTERS } from "../configs/auditLog.filters";
import { useAuditLogs } from "../hooks/useAuditLogs";
import type { IAuditLogRecord } from "../types/auditLog.types";
import type { AuditLogFilterValues } from "../types/auditLogFilter.types";
import {
  countActiveFilters,
  toAuditLogQueryParams,
} from "../utils/auditLog.filters";

const PAGE_SIZE = 20;

export const AuditLogPage = () => {
  const [filters, setFilters] = useState<AuditLogFilterValues>(
    DEFAULT_AUDIT_LOG_FILTERS,
  );
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<IAuditLogRecord | null>(
    null,
  );

  const queryParams = useMemo(
    () => toAuditLogQueryParams(filters, page, PAGE_SIZE),
    [filters, page],
  );

  const { data, isPending, isError, isFetching, refetch } =
    useAuditLogs(queryParams);

  const records = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const total = data?.meta?.total;
  const hasFilters = countActiveFilters(filters) > 0;

  // A new filter always starts from the first page
  const handleApply = (next: AuditLogFilterValues) => {
    setFilters(next);
    setPage(1);
  };

  const handleReset = () => {
    setFilters(DEFAULT_AUDIT_LOG_FILTERS);
    setPage(1);
  };

  const renderContent = () => {
    if (isPending) {
      return <TableLoadingState rows={8} columns={5} />;
    }

    // If a refresh fails but old data exists, the list stays on screen
    if (isError && !data) {
      return (
        <ErrorState
          title="Failed to Load Audit Logs"
          description="Unable to load audit logs. Please try again."
          onRetry={() => void refetch()}
        />
      );
    }

    if (records.length === 0) {
      return (
        <EmptyState
          title={hasFilters ? "No Matching Audit Logs" : "No Audit Logs Yet"}
          description={
            hasFilters
              ? "No audit event matches the selected filters. Try changing or clearing them."
              : "Audit events will appear here when something changes in your mess."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={handleReset}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      );
    }

    return (
      <div
        aria-busy={isFetching}
        className={cn(
          "space-y-2 transition-opacity",
          // The old page stays visible, only dimmed, while the next page loads
          isFetching && "opacity-60",
        )}
      >
        {typeof total === "number" && (
          <p className="text-xs text-theme-text-muted" aria-live="polite">
            {total.toLocaleString("en-US")} {total === 1 ? "event" : "events"}
          </p>
        )}

        <AuditLogTable
          records={records}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          onSelect={setSelectedRecord}
        />
      </div>
    );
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
            onApply={handleApply}
            onReset={handleReset}
          />

          {renderContent()}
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
