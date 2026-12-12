import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";

import { createJobColumns } from "../configs/job.columns";
import { useMonitoringJobs } from "../hooks/useMonitoringJobs";
import type {
  IMonitoringJob,
  IMonitoringJobListParams,
} from "../types/systemMonitoring.types";
import { JobMonitorDetails } from "./JobMonitorDetails";
import { JobMonitorFilters } from "./JobMonitorFilters";

const DEFAULT_FILTERS: IMonitoringJobListParams = {
  page: 1,
  limit: 20,
};

const filterJobsClientSide = (jobs: IMonitoringJob[], search: string) => {
  const q = search.trim().toLowerCase();
  if (!q) return jobs;

  return jobs.filter((job) => {
    const haystack = [
      job.jobId,
      job.source,
      job.status,
      job.tenantId ?? "",
      job.lastError ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
};

export const JobMonitorTable = () => {
  const [filters, setFilters] = useState<IMonitoringJobListParams>(
    DEFAULT_FILTERS,
  );
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<IMonitoringJob | null>(null);

  const { data, isPending, isError, isFetching, refetch } =
    useMonitoringJobs(filters);

  const jobs = data?.data ?? [];
  const filtered = useMemo(
    () => filterJobsClientSide(jobs, search),
    [jobs, search],
  );
  const totalPages = data?.meta?.totalPages ?? 1;
  const page = filters.page ?? 1;

  const columns = useMemo(
    () => createJobColumns((job) => setSelected(job)),
    [],
  );

  const handleFilterChange = (next: IMonitoringJobListParams) => {
    setFilters({ ...next, page: 1, limit: next.limit ?? 20 });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setSearch("");
  };

  if (isPending) {
    return <TableLoadingState rows={8} columns={6} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load jobs"
        description="Background job list could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <JobMonitorFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search job id, tenant, error…"
            debounce
          />
        </div>
        {isFetching ? (
          <span className="text-xs text-theme-text-muted">Refreshing…</span>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={search || filters.source || filters.status ? "No matching jobs" : "No jobs"}
          description="No background jobs match the current filters."
        />
      ) : (
        <>
          <Table
            columns={columns}
            data={filtered}
            rowKey={(row) => `${row.source}:${row.jobId}`}
            updating={isFetching}
            error={isError}
            refetch={() => void refetch()}
            message={{
              empty: {
                title: "No jobs",
                description: "No jobs to display.",
              },
              error: {
                title: "Failed to refresh jobs",
                description: "Showing the last successful snapshot if available.",
              },
            }}
          />

          {totalPages > 1 ? (
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={(nextPage) =>
                setFilters((prev) => ({ ...prev, page: nextPage }))
              }
            />
          ) : null}
        </>
      )}

      <JobMonitorDetails
        job={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
