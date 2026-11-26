import { env } from "@/configs/env.js";
import sequelize from "@/configs/db.js";
import { MealRequestSchedulerLock } from "@/modules/mealRequest/mealRequestSchedulerLock.model.js";
import { logger } from "@/utils/logger.js";
import { APP_TIMEZONE, appTime } from "@/configs/time.js";
import { runMealRequestGeneration } from "./mealRequest.handler.js";
import {
  getMealAutomationRunAt,
  getNextMaghribTime,
  isMealAutomationDue,
  logMealAutomationSchedule,
  MAGHRIB_DELAY_MINUTES,
} from "@/jobs/mealRequest/mealRequest.time.js";
import {
  canAcquireSchedulerLease,
  getNextMealAutomationDate,
} from "@/jobs/mealRequest/mealRequest.scheduler.logic.js";
import cron from "node-cron";
import { hostname } from "node:os";
import { randomUUID } from "node:crypto";
import type { Transaction } from "sequelize";
import { mealRequestApprovalJobService } from "@/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.js";

const LOCK_KEY = "daily-meal-scheduler";
const LOCK_LEASE_MS = 45_000;
const SCHEDULER_ID = `${hostname().slice(0, 40)}:${process.pid}:${randomUUID()}`;

const FAILED_RUN_RETRY_DELAY_MS = 60_000;

let schedulerTask: ReturnType<typeof cron.schedule> | null = null;
let activeTick: Promise<void> | null = null;

// After a failed run the scheduler waits a little, so one broken run does not repeat every 10 seconds
let retryNotBefore = 0;

const acquireSchedulerLease = async (now: Date): Promise<boolean> => {
  return sequelize.transaction(async (transaction: Transaction) => {
    const lease = await MealRequestSchedulerLock.findByPk(LOCK_KEY, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!lease) {
      throw new Error("Daily meal scheduler lease row is missing.");
    }

    if (
      !canAcquireSchedulerLease({
        lockedBy: lease.lockedBy,
        leaseExpiresAt: lease.leaseExpiresAt,
        owner: SCHEDULER_ID,
        now,
      })
    ) {
      return false;
    }

    await lease.update(
      {
        lockedBy: SCHEDULER_ID,
        leaseExpiresAt: new Date(now.getTime() + LOCK_LEASE_MS),
      },
      { transaction },
    );

    return true;
  });
};

const releaseSchedulerLease = async (): Promise<void> => {
  await MealRequestSchedulerLock.update(
    { lockedBy: null, leaseExpiresAt: null },
    { where: { lockKey: LOCK_KEY, lockedBy: SCHEDULER_ID } },
  );
};

const runSchedulerTick = async (): Promise<void> => {
  if (Date.now() < retryNotBefore) return;

  const now = new Date();
  let hasLease: boolean;
  try {
    hasLease = await acquireSchedulerLease(now);
  } catch (error) {
    logger.error(
      { error, schedulerId: SCHEDULER_ID },
      "Daily meal scheduler lease acquisition failed",
    );
    return;
  }

  if (!hasLease) return;

  try {
    const lease = await MealRequestSchedulerLock.findByPk(LOCK_KEY);
    if (!lease) {
      throw new Error("Daily meal scheduler lease row is missing.");
    }

    const today = appTime(now).format("YYYY-MM-DD");
    const automationDate = getNextMealAutomationDate(
      lease.lastScheduledDate,
      today,
    );
    if (!automationDate || !isMealAutomationDue(now, automationDate)) return;

    const runAt = getMealAutomationRunAt(automationDate);
    logMealAutomationSchedule(runAt);

    // automationDate is the date whose Maghrib triggers this run:
    // 1. APPROVE the requests that already exist for automationDate (today)
    // 2. GENERATE the requests for automationDate + 1 day (tomorrow), they stay PENDING
    const approvalDate = automationDate;
    const generationDate = appTime(automationDate)
      .add(1, "day")
      .format("YYYY-MM-DD");

    // The two jobs do not depend on each other and both are idempotent (unique keys).
    // One failing must never stop the other. A run that failed is not recorded below,
    // so it is tried again later and nothing is created twice.
    const [approval, generation] = await Promise.allSettled([
      mealRequestApprovalJobService.enqueueForDateRange({
        fromDate: appTime(approvalDate).startOf("day").toDate(),
        toDate: appTime(approvalDate).endOf("day").toDate(),
      }),
      runMealRequestGeneration(appTime(generationDate).startOf("day").toDate()),
    ]);

    if (approval.status === "rejected" || generation.status === "rejected") {
      if (approval.status === "rejected") {
        logger.error(
          { error: approval.reason, approvalDate, schedulerId: SCHEDULER_ID },
          "Daily meal approval enqueue failed",
        );
      }

      if (generation.status === "rejected") {
        logger.error(
          {
            error: generation.reason,
            generationDate,
            schedulerId: SCHEDULER_ID,
          },
          "Daily meal generation enqueue failed",
        );
      }

      retryNotBefore = Date.now() + FAILED_RUN_RETRY_DELAY_MS;
      return;
    }

    const [updated] = await MealRequestSchedulerLock.update(
      { lastScheduledDate: automationDate },
      { where: { lockKey: LOCK_KEY, lockedBy: SCHEDULER_ID } },
    );
    if (updated !== 1) {
      throw new Error(
        "Daily meal scheduler lease was lost before recording the run.",
      );
    }

    logger.info(
      {
        automationDate,
        approvalDate,
        approvalJobsAffectedCount: approval.value,
        generationDate: appTime(generation.value.date).format("YYYY-MM-DD"),
        jobsAffectedCount: generation.value.jobsAffectedCount,
        timezone: APP_TIMEZONE,
      },
      "Daily meal automation work enqueued",
    );
  } catch (error) {
    retryNotBefore = Date.now() + FAILED_RUN_RETRY_DELAY_MS;

    logger.error(
      { error, schedulerId: SCHEDULER_ID },
      "Daily meal scheduler tick failed",
    );
  } finally {
    try {
      await releaseSchedulerLease();
    } catch (error) {
      logger.error(
        { error, schedulerId: SCHEDULER_ID },
        "Daily meal scheduler lease release failed",
      );
    }
  }
};

export const startMealRequestJob = (): void => {
  if (schedulerTask) return;
  const nextRunAt = getNextMaghribTime();

  logMealAutomationSchedule(nextRunAt);

  logger.info(
    {
      nextRunAt: appTime(nextRunAt).format("YYYY-MM-DD HH:mm:ss"),
      timezone: APP_TIMEZONE,
      delayMinutes: MAGHRIB_DELAY_MINUTES,
    },
    "Next meal automation run time",
  );

  logger.info(
    { timezone: APP_TIMEZONE, schedulerId: SCHEDULER_ID },
    "Distributed daily meal scheduler started",
  );
  schedulerTask = cron.schedule(
    "*/10 * * * * *",
    async () => {
      if (activeTick) return;
      activeTick = runSchedulerTick().finally(() => {
        activeTick = null;
      });
      await activeTick;
    },
    {
      name: "daily-meal-request-scheduler",
      timezone: env.APP_TIMEZONE,
      noOverlap: true,
    },
  );
};

export const stopMealRequestJob = async (): Promise<void> => {
  schedulerTask?.stop();
  schedulerTask = null;

  if (activeTick) await activeTick;
};
