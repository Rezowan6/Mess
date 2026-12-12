import { randomUUID } from "node:crypto";
import os from "node:os";
import { Op } from "sequelize";
import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import { LAST_ERROR_MAX_LENGTH } from "../systemMonitoring.interface.js";
import type {
  LastRunStatus,
  WorkerType,
} from "../systemMonitoring.interface.js";
import { SystemMonitoringWorker } from "./systemMonitoringWorker.model.js";
import { systemMonitoringWorkerRepository } from "./systemMonitoringWorker.repository.js";

const instanceId = randomUUID();
const localWorkers = new Map<string, WorkerType>();
let heartbeatTimer: NodeJS.Timeout | null = null;

const swallow = async (action: string, run: () => Promise<void>) => {
  try {
    await run();
  } catch (error) {
    logger.error({ error, action }, "Monitoring registry write failed");
  }
};

const truncate = (value: string) =>
  value.replace(/\s+/g, " ").slice(0, LAST_ERROR_MAX_LENGTH);

const ensureHeartbeat = () => {
  if (heartbeatTimer) return;
  heartbeatTimer = setInterval(() => {
    void heartbeatAll();
  }, env.MONITORING_HEARTBEAT_INTERVAL_MS);
  heartbeatTimer.unref();
};

const heartbeatAll = () =>
  swallow("heartbeat", async () => {
    const names = [...localWorkers.keys()];
    if (names.length === 0) return;
    await SystemMonitoringWorker.update(
      { lastHeartbeatAt: new Date(), status: "online" },
      {
        where: {
          instanceId,
          workerName: { [Op.in]: names },
          status: { [Op.notIn]: ["stopping", "stopped"] },
        },
      },
    );
  });

export const workerRegistry = {
  noteStarted(workerName: string, workerType: WorkerType) {
    localWorkers.set(workerName, workerType);
    ensureHeartbeat();
    void swallow("register", async () => {
      const existing = await systemMonitoringWorkerRepository.findOne(
        instanceId,
        workerName,
      );
      const now = new Date();

      const [worker, created] = await SystemMonitoringWorker.findOrCreate({
        where: {
          instanceId,
          workerName,
        },
        defaults: {
          id: randomUUID(),
          instanceId,
          workerName,
          workerType,
          processRole: env.PROCESS_ROLE,
          hostName: os.hostname(),
          processId: process.pid,
          status: "online",
          lastHeartbeatAt: now,
        },
      });

      if (!created) {
        await worker.update({
          workerType,
          processRole: env.PROCESS_ROLE,
          hostName: os.hostname(),
          processId: process.pid,
          status: "online",
          lastHeartbeatAt: now,
        });
      }
    });
  },

  async markStopped(workerName: string) {
    localWorkers.delete(workerName);
    await swallow("markStopped", async () => {
      await SystemMonitoringWorker.update(
        { status: "stopped" },
        { where: { instanceId, workerName } },
      );
    });
  },

  async markAllStopped() {
    const names = [...localWorkers.keys()];
    localWorkers.clear();
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    await swallow("markAllStopped", async () => {
      await SystemMonitoringWorker.update(
        { status: "stopped" },
        {
          where: {
            instanceId,
            ...(names.length > 0 ? { workerName: { [Op.in]: names } } : {}),
          },
        },
      );
    });
  },

  recordRunStart(workerName: string) {
    void swallow("recordRunStart", async () => {
      await SystemMonitoringWorker.update(
        { lastRunStartedAt: new Date(), lastRunStatus: null, lastError: null },
        { where: { instanceId, workerName } },
      );
    });
  },

  recordRunSuccess(workerName: string) {
    void swallow("recordRunSuccess", async () => {
      await SystemMonitoringWorker.update(
        {
          lastRunFinishedAt: new Date(),
          lastRunStatus: "success" satisfies LastRunStatus,
        },
        { where: { instanceId, workerName } },
      );
    });
  },

  recordRunFailure(workerName: string, error: unknown) {
    const message = truncate(
      error instanceof Error ? error.message : "worker failure",
    );
    void swallow("recordRunFailure", async () => {
      await SystemMonitoringWorker.update(
        {
          lastRunFinishedAt: new Date(),
          lastRunStatus: "failure" satisfies LastRunStatus,
          lastError: message,
        },
        { where: { instanceId, workerName } },
      );
    });
  },
};
