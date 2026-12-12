import type { MonitoringJobSource } from "../types/systemMonitoring.types";

export const systemMonitoring = {
  all: () => ["system-monitoring"] as const,
  overview: () => ["system-monitoring", "overview"] as const,
  workers: () => ["system-monitoring", "workers"] as const,
  jobs: () => ["system-monitoring", "jobs"] as const,
  jobDetails: (source?: MonitoringJobSource, jobId?: string) =>
    ["system-monitoring", "job", source, jobId] as const,
  alerts: () => ["system-monitoring", "alerts"] as const,

  // --- Billing Monitoring Keys ---
  billing: {
    all: () => [...systemMonitoring.all(), "billing"] as const,
    overview: () => [...systemMonitoring.billing.all(), "overview"] as const,
    payments: (params?: unknown) =>
      [...systemMonitoring.billing.all(), "payments", params] as const,
    paymentDetails: (paymentId: string) =>
      [...systemMonitoring.billing.all(), "payment", paymentId] as const,
    subscriptions: (params?: unknown) =>
      [...systemMonitoring.billing.all(), "subscriptions", params] as const,
    subscriptionDiagnostics: (subscriptionId: string) =>
      [
        ...systemMonitoring.billing.all(),
        "subscription",
        subscriptionId,
        "diagnostics",
      ] as const,
    tenantModuleAccess: (tenantId: string) =>
      [
        ...systemMonitoring.billing.all(),
        "tenant",
        tenantId,
        "module-access",
      ] as const,
    reconciliationJobs: (params?: unknown) =>
      [
        ...systemMonitoring.billing.all(),
        "reconciliation-jobs",
        params,
      ] as const,
    reconciliationJobDetails: (jobId: string) =>
      [...systemMonitoring.billing.all(), "reconciliation-job", jobId] as const,
    incidents: (params?: unknown) =>
      [...systemMonitoring.billing.all(), "incidents", params] as const,
  },
};
