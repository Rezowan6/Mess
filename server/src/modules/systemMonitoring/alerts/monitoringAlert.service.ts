import { randomUUID } from "node:crypto";
import { Op, literal } from "sequelize";
import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import { jobMonitorService } from "../jobs/jobMonitor.service.js";
import { SystemMonitoringWorker } from "../workers/systemMonitoringWorker.model.js";
import { MonitoringAlert } from "./monitoringAlert.model.js";
import type { AlertType } from "./monitoringAlert.model.js";

import { Payment } from "@/modules/payment/payment.model.js";
import { PaymentStatus } from "@/modules/payment/payment.interface.js";
import { Subscription } from "@/modules/subscription/subscription.model.js";
import { SubscriptionStatus } from "@/modules/subscription/subscription.interface.js";
import { BillingReconciliationJob } from "@/modules/payment/reconciliation/billingReconciliationJob.model.js";
import { ReconciliationJobStatus } from "@/modules/payment/reconciliation/billingReconciliationJob.interface.js";

const openOrTouch = async (input: {
  alertKey: string;
  alertType: AlertType;
  source?: string;
  workerName?: string;
  message: string;
}) => {
  const now = new Date();
  const existing = await MonitoringAlert.findOne({
    where: { alertKey: input.alertKey },
  });
  if (!existing) {
    await MonitoringAlert.create({
      id: randomUUID(),
      alertKey: input.alertKey,
      alertType: input.alertType,
      source: input.source ?? null,
      workerName: input.workerName ?? null,
      state: "open",
      message: input.message.slice(0, 500),
      openedAt: now,
      lastSeenAt: now,
    });
    return;
  }
  if (existing.state === "resolved") {
    await existing.update({
      state: "open",
      openedAt: now,
      lastSeenAt: now,
      resolvedAt: null,
      resolveReason: null,
      message: input.message.slice(0, 500),
    });
    return;
  }
  await existing.update({
    lastSeenAt: now,
    message: input.message.slice(0, 500),
  });
};

const resolveMissing = async (
  alertKeyPrefix: string,
  activeKeys: Set<string>,
) => {
  const openRows = await MonitoringAlert.findAll({
    where: {
      state: { [Op.ne]: "resolved" },
      alertKey: { [Op.like]: `${alertKeyPrefix}%` },
    },
    limit: 200,
  });
  const now = new Date();
  for (const row of openRows) {
    if (!activeKeys.has(row.alertKey)) {
      await row.update({
        state: "resolved",
        resolvedAt: now,
        resolveReason: "condition cleared",
      });
    }
  }
};

export const monitoringAlertService = {
  async scan() {
    const activeOffline = new Set<string>();
    // --- BILLING INCIDENT SCANNING ---
    const billingAlertsActive = new Set<string>();

    const workers = await SystemMonitoringWorker.findAll({ limit: 500 });
    const now = Date.now();
    for (const worker of workers) {
      if (worker.status === "stopped") continue;
      const age = now - worker.lastHeartbeatAt.getTime();
      const key = `worker:${worker.workerName}:${worker.instanceId}`;
      if (age > env.MONITORING_HEARTBEAT_OFFLINE_MS) {
        activeOffline.add(key);
        await openOrTouch({
          alertKey: key,
          alertType: "worker_offline",
          workerName: worker.workerName,
          message: `${worker.workerName} heartbeat offline`,
        });
      } else if (age > env.MONITORING_HEARTBEAT_STALE_MS) {
        activeOffline.add(`${key}:stale`);
        await openOrTouch({
          alertKey: `${key}:stale`,
          alertType: "worker_heartbeat_stale",
          workerName: worker.workerName,
          message: `${worker.workerName} heartbeat stale`,
        });
      }
    }
    await resolveMissing("worker:", activeOffline);

    const overview = await jobMonitorService.overview();
    const activeBacklog = new Set<string>();
    for (const source of overview.sources) {
      if (source.expiredLease > 0) {
        const key = `stuck:${source.source}`;
        activeBacklog.add(key);
        await openOrTouch({
          alertKey: key,
          alertType: "stuck_job",
          source: source.source,
          message: `${source.source} has ${source.expiredLease} expired leases`,
        });
      }
      if (source.pending >= env.MONITORING_BACKLOG_PENDING_THRESHOLD) {
        const key = `backlog:${source.source}`;
        activeBacklog.add(key);
        await openOrTouch({
          alertKey: key,
          alertType: "queue_backlog_high",
          source: source.source,
          message: `${source.source} pending ${source.pending}`,
        });
      }
      if (source.failed >= env.MONITORING_FAILURE_COUNT_THRESHOLD) {
        const key = `failed:${source.source}`;
        activeBacklog.add(key);
        await openOrTouch({
          alertKey: key,
          alertType: "repeated_job_failure",
          source: source.source,
          message: `${source.source} failed ${source.failed}`,
        });
      }
    }

    // 1. Stuck Pending Payments (> 2 hours)
    const stuckPending = await Payment.findAll({
      where: {
        status: PaymentStatus.PENDING,
        createdAt: { [Op.lt]: new Date(Date.now() - 2 * 60 * 60 * 1000) },
      },
      limit: 50,
    });
    for (const p of stuckPending) {
      const key = `billing:payment:${p.id}:pending_stuck`;
      billingAlertsActive.add(key);
      await openOrTouch({
        alertKey: key,
        alertType: "payment_pending_stuck",
        source: "payment",
        message: `Payment ${p.id} stuck in PENDING`,
      });
    }

    // 2. Failed Reconciliation Jobs needing review
    const failedJobs = await BillingReconciliationJob.findAll({
      where: {
        status: ReconciliationJobStatus.FAILED,
        attempts: { [Op.gte]: 3 },
      },
      limit: 50,
    });
    for (const j of failedJobs) {
      const key = `billing:job:${j.id}:failed`;
      billingAlertsActive.add(key);
      await openOrTouch({
        alertKey: key,
        alertType: "repeated_job_failure",
        source: "reconciliation",
        message: `Reconciliation job ${j.id} failed ${j.attempts} times`,
      });
    }

    await resolveMissing("billing:", billingAlertsActive);
    // --- END BILLING INCIDENT SCANNING ---

    await resolveMissing("stuck:", activeBacklog);
    await resolveMissing("backlog:", activeBacklog);
    await resolveMissing("failed:", activeBacklog);

    const alertCutoff = new Date(
      Date.now() - env.MONITORING_ALERT_RETENTION_DAYS * 86_400_000,
    );
    await MonitoringAlert.destroy({
      where: { state: "resolved", resolvedAt: { [Op.lt]: alertCutoff } },
    });
    const workerCutoff = new Date(
      Date.now() - env.MONITORING_WORKER_RETENTION_DAYS * 86_400_000,
    );
    await SystemMonitoringWorker.destroy({
      where: { status: "stopped", updatedAt: { [Op.lt]: workerCutoff } },
    });
  },

  list(state?: "open" | "acknowledged" | "resolved", category?: "billing") {
    return MonitoringAlert.findAll({
      where: {
        ...(state ? { state } : { state: { [Op.ne]: "resolved" } }),

        ...(category === "billing"
          ? { alertKey: { [Op.like]: "billing:%" } }
          : {}),
      },
      order: [["lastSeenAt", "DESC"]],
      limit: 100,
    });
  },

  async acknowledge(id: string) {
    const row = await MonitoringAlert.findByPk(id);
    if (!row || row.state === "resolved") return null;
    await row.update({ state: "acknowledged", acknowledgedAt: new Date() });
    return row;
  },
};

let scanTimer: NodeJS.Timeout | null = null;

export const startMonitoringAlertScan = () => {
  if (scanTimer) return;
  scanTimer = setInterval(() => {
    void monitoringAlertService.scan().catch((error: unknown) => {
      logger.error({ error }, "Monitoring alert scan failed");
    });
  }, env.MONITORING_ALERT_SCAN_INTERVAL_MS);
  scanTimer.unref();
};

export const stopMonitoringAlertScan = async () => {
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = null;
};
