import { env } from "@/configs/env.js";
import { SystemMonitoringWorker } from "./workers/systemMonitoringWorker.model.js";
import { jobMonitorService } from "./jobs/jobMonitor.service.js";
import type { JobSource } from "./systemMonitoring.interface.js";
import { LAST_ERROR_MAX_LENGTH } from "./systemMonitoring.interface.js";
import { monitoringAlertService } from "./alerts/monitoringAlert.service.js";

const presence = (lastHeartbeatAt: Date) => {
  const age = Date.now() - lastHeartbeatAt.getTime();
  if (age > env.MONITORING_HEARTBEAT_OFFLINE_MS) return "offline";
  if (age > env.MONITORING_HEARTBEAT_STALE_MS) return "stale";
  return "online";
};

export const systemMonitoringService = {
  async overview() {
    const [jobs, workers] = await Promise.all([
      jobMonitorService.overview(),
      SystemMonitoringWorker.findAll({
        attributes: ["status", "lastHeartbeatAt"],
      }),
    ]);
    return {
      workers: {
        total: workers.length,
        online: workers.filter(
          (row) => presence(row.lastHeartbeatAt) === "online",
        ).length,
        stale: workers.filter(
          (row) => presence(row.lastHeartbeatAt) === "stale",
        ).length,
        offline: workers.filter(
          (row) => presence(row.lastHeartbeatAt) === "offline",
        ).length,
      },
      sources: jobs.sources,
      alerts: (await monitoringAlertService.list("open"))
        .slice(0, 20)
        .map((row) => ({
          id: row.id,
          alertType: row.alertType,
          source: row.source,
          workerName: row.workerName,
          state: row.state,
          message: row.message,
          openedAt: row.openedAt.toISOString(),
        })),
    };
  },

  async workers() {
    const rows = await SystemMonitoringWorker.findAll({
      order: [["workerName", "ASC"]],
    });
    return rows.map((row) => ({
      id: row.id,
      instanceId: row.instanceId,
      workerName: row.workerName,
      workerType: row.workerType,
      processRole: row.processRole,
      status: row.status,
      presence: presence(row.lastHeartbeatAt),
      lastHeartbeatAt: row.lastHeartbeatAt.toISOString(),
      lastRunStartedAt: row.lastRunStartedAt?.toISOString() ?? null,
      lastRunFinishedAt: row.lastRunFinishedAt?.toISOString() ?? null,
      lastRunStatus: row.lastRunStatus,
      lastError: row.lastError?.slice(0, LAST_ERROR_MAX_LENGTH) ?? null,
    }));
  },

  jobs(query: {
    page: number;
    limit: number;
    source?: JobSource;
    status?:
      | "pending"
      | "processing"
      | "completed"
      | "failed"
      | "retrying"
      | "cancelled"
      | "stuck";
    tenantId?: string;
  }) {
    return jobMonitorService.list(query);
  },

  job(source: JobSource, jobId: string) {
    return jobMonitorService.detail(source, jobId);
  },

  async alerts(state?: "open" | "acknowledged" | "resolved") {
    const rows = await monitoringAlertService.list(state);
    return rows.map((row) => ({
      id: row.id,
      alertType: row.alertType,
      source: row.source,
      workerName: row.workerName,
      state: row.state,
      message: row.message,
      openedAt: row.openedAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
    }));
  },

  acknowledge(id: string) {
    return monitoringAlertService.acknowledge(id);
  },
};
