import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { Select } from "@/shared/components/ui/Select";

import { JOB_SOURCE_LABEL } from "../configs/monitoringStatus.config";
import {
  MONITORING_JOB_SOURCES,
  MONITORING_JOB_STATUSES,
  type IMonitoringJobListParams,
  type MonitoringJobSource,
  type MonitoringJobStatus,
} from "../types/systemMonitoring.types";

interface Props {
  filters: IMonitoringJobListParams;
  onChange: (next: IMonitoringJobListParams) => void;
  onReset: () => void;
}

const sourceOptions = [
  { value: "", label: "All sources" },
  ...MONITORING_JOB_SOURCES.map((source) => ({
    value: source,
    label: JOB_SOURCE_LABEL[source] ?? source,
  })),
];

const statusOptions = [
  { value: "", label: "All statuses" },
  ...MONITORING_JOB_STATUSES.map((status) => ({
    value: status,
    label: status.charAt(0).toUpperCase() + status.slice(1),
  })),
];

export const JobMonitorFilters = ({ filters, onChange, onReset }: Props) => {
  const hasActive =
    Boolean(filters.source) ||
    Boolean(filters.status) ||
    Boolean(filters.tenantId);

  return (
    <div className="flex flex-col gap-3 rounded-theme-sm border border-theme-border-subtle bg-theme-neu-surface p-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="min-w-[10rem] flex-1">
        <Select
          label="Source"
          options={sourceOptions}
          value={filters.source ?? ""}
          onChange={(event) =>
            onChange({
              ...filters,
              source: (event.target.value || undefined) as
                | MonitoringJobSource
                | undefined,
            })
          }
        />
      </div>

      <div className="min-w-[9rem] flex-1">
        <Select
          label="Status"
          options={statusOptions}
          value={filters.status ?? ""}
          onChange={(event) =>
            onChange({
              ...filters,
              status: (event.target.value || undefined) as
                | MonitoringJobStatus
                | undefined,
            })
          }
        />
      </div>

      <div className="min-w-[10rem] flex-1">
        <Input
          label="Tenant ID"
          value={filters.tenantId ?? ""}
          onChange={(event) =>
            onChange({
              ...filters,
              tenantId: event.target.value.trim() || undefined,
            })
          }
          placeholder="Optional tenant id"
        />
      </div>

      {hasActive ? (
        <Button type="button" variant="ghost" onClick={onReset}>
          Reset
        </Button>
      ) : null}
    </div>
  );
};
