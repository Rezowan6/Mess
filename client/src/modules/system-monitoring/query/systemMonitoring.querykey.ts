import type { MonitoringJobSource } from "../types/systemMonitoring.types";

export const systemMonitoring = {
  all: () => ["system-monitoring"] as const,
  overview: () => ["system-monitoring", "overview"] as const,
  workers: () => ["system-monitoring", "workers"] as const,
  jobs: () => ["system-monitoring", "jobs"] as const,
  jobDetails: (source?: MonitoringJobSource, jobId?: string) =>
    ["system-monitoring", "job", source, jobId] as const,
  alerts: () => ["system-monitoring", "alerts"] as const,
};
