import { useMemo, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { SummaryStat } from "@/shared/components/ui/SummaryStat";
import { Table } from "@/shared/components/ui/Table";

import { workerColumns } from "../configs/worker.columns";
import { useMonitoringWorkers } from "../hooks/useMonitoringWorkers";
import type { IMonitoringWorker } from "../types/systemMonitoring.types";

const filterWorkers = (workers: IMonitoringWorker[], search: string) => {
  const q = search.trim().toLowerCase();
  if (!q) return workers;

  return workers.filter((worker) => {
    const haystack = [
      worker.workerName,
      worker.instanceId,
      worker.workerType,
      worker.processRole,
      worker.presence,
      worker.status,
      worker.lastError ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });
};

export const WorkerStatusTable = () => {
  const [search, setSearch] = useState("");
  const { data, isPending, isError, isFetching, refetch } =
    useMonitoringWorkers();

  const workers = data?.data ?? [];
  const filtered = useMemo(
    () => filterWorkers(workers, search),
    [workers, search],
  );

  const counts = useMemo(() => {
    return workers.reduce(
      (acc, worker) => {
        acc.total += 1;
        if (worker.presence === "online") acc.online += 1;
        if (worker.presence === "stale") acc.stale += 1;
        if (worker.presence === "offline") acc.offline += 1;
        return acc;
      },
      { total: 0, online: 0, stale: 0, offline: 0 },
    );
  }, [workers]);

  if (isPending) {
    return <TableLoadingState rows={6} columns={6} />;
  }

  if (isError && !data) {
    return (
      <ErrorState
        title="Failed to load workers"
        description="Worker heartbeat data could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryStat
          label="Total"
          amount={counts.total}
          prefix=""
          decimals={0}
          tone="info"
          layout="stacked"
        />
        <SummaryStat
          label="Online"
          amount={counts.online}
          prefix=""
          decimals={0}
          tone="success"
          layout="stacked"
        />
        <SummaryStat
          label="Stale"
          amount={counts.stale}
          prefix=""
          decimals={0}
          tone="warning"
          layout="stacked"
        />
        <SummaryStat
          label="Offline"
          amount={counts.offline}
          prefix=""
          decimals={0}
          tone="error"
          layout="stacked"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search workers, instance, type…"
            debounce
          />
        </div>
        {isFetching ? (
          <span className="text-xs text-theme-text-muted">Refreshing…</span>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={search ? "No matching workers" : "No workers reported"}
          description={
            search
              ? "Try a different search term."
              : "No worker heartbeat records are available yet."
          }
        />
      ) : (
        <Table
          columns={workerColumns}
          data={filtered}
          rowKey="id"
          updating={isFetching}
          error={isError}
          refetch={() => void refetch()}
          message={{
            empty: {
              title: "No workers",
              description: "No worker records to display.",
            },
            error: {
              title: "Failed to refresh workers",
              description: "Showing the last successful snapshot if available.",
            },
          }}
        />
      )}
    </div>
  );
};
