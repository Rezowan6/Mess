import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { Op } from "sequelize";
import cron from "node-cron";

import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import { MealRequestNotificationOutbox } from "@/modules/mealRequestNotification/mealRequestNotificationOutbox.model.js";
import {
  MealRequestNotificationChannelStatus as ChannelStatus,
  MealRequestNotificationOutboxStatus as OutboxStatus,
} from "@/modules/mealRequestNotification/mealRequestNotification.constants.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { pushService } from "@/modules/pushSubscription/push.service.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import {
  recordJobCompleted,
  recordJobFailed,
  createScopedMetrics,
  recordEventEmissionRate,
} from "@/utils/metrics.js";
import {
  emitMealNotificationInvalidations,
  getMealNotificationRetryDelayMs,
  shouldRetryMealNotificationPush,
} from "@/modules/mealRequestNotification/mealRequestNotification.logic.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";
import { emitMealApprovalDomainInvalidations } from "@/modules/mealRequestNotification/mealRequestNotification.logic.js";

const workerPrefix = `${hostname().slice(0, 32)}:${process.pid}`;
const lockMs = env.MEAL_NOTIFICATION_LOCK_SECONDS * 1_000;
const maxAttempts = env.MEAL_NOTIFICATION_MAX_ATTEMPTS;
const batchSize = env.MEAL_NOTIFICATION_BATCH_SIZE;

let persistenceTask: ReturnType<typeof cron.schedule> | null = null;
let pushTask: ReturnType<typeof cron.schedule> | null = null;
let realtimeTask: ReturnType<typeof cron.schedule> | null = null;
let persistenceCycle: Promise<void> | null = null;
let pushCycle: Promise<void> | null = null;
let realtimeCycle: Promise<void> | null = null;
let lastPushStartedAt = 0;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isDeadlockError = (error: unknown): boolean => {
  const value = error as {
    code?: string;
    errno?: number;
    parent?: { code?: string; errno?: number };
    original?: { code?: string; errno?: number };
  };

  return (
    value.code === "ER_LOCK_DEADLOCK" ||
    value.errno === 1213 ||
    value.parent?.code === "ER_LOCK_DEADLOCK" ||
    value.parent?.errno === 1213 ||
    value.original?.code === "ER_LOCK_DEADLOCK" ||
    value.original?.errno === 1213
  );
};

const withDeadlockRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries = 4,
): Promise<T> => {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!isDeadlockError(error) || attempt === maxRetries) {
        throw error;
      }

      const backoffMs = 100 * 2 ** attempt + Math.floor(Math.random() * 100);

      logger.warn(
        {
          attempt: attempt + 1,
          maxRetries,
          backoffMs,
        },
        "Database deadlock detected; retrying notification transaction",
      );

      await sleep(backoffMs);
    }
  }

  throw new Error("Notification transaction retry limit exceeded.");
};

const retryAt = (attempt: number): Date =>
  new Date(Date.now() + getMealNotificationRetryDelayMs(attempt));

export const assertMealNotificationDatabaseVersion =
  async (): Promise<void> => {
    const [rows] = await sequelize.query("SELECT VERSION() AS version", {
      raw: true,
    });
    const version = (rows as Array<{ version?: string }>)[0]?.version;
    const parsed = version?.match(/(\d+)\.(\d+)\.(\d+)/);
    if (!version || !parsed) {
      throw new Error("Unable to determine the database version.");
    }

    const major = Number(parsed[1]);
    const minor = Number(parsed[2]);
    const isMariaDb = version.toLowerCase().includes("mariadb");
    const supportsSkipLocked = isMariaDb
      ? major > 10 || (major === 10 && minor >= 6)
      : major >= 8;

    if (!supportsSkipLocked) {
      throw new Error(
        `Meal notification workers require MySQL 8.0+ or MariaDB 10.6+ for SKIP LOCKED; found ${version}.`,
      );
    }
  };

const claimPersistenceBatch = async (workerId: string) =>
  withDeadlockRetry(() =>
    sequelize.transaction(async (transaction) => {
      const now = new Date();
      const events = await MealRequestNotificationOutbox.findAll({
        where: {
          [Op.or]: [
            { status: OutboxStatus.PENDING, availableAt: { [Op.lte]: now } },
            {
              status: OutboxStatus.PROCESSING,
              leaseExpiresAt: { [Op.lte]: now },
            },
          ],
        },
        order: [["id", "ASC"]],
        limit: batchSize,
        transaction,
        lock: transaction.LOCK.UPDATE,
        skipLocked: true,
      });

      const claimed = [];
      for (const event of events) {
        if (event.attempts >= maxAttempts) {
          await event.update(
            {
              status: OutboxStatus.FAILED,
              lockedBy: null,
              lockedAt: null,
              leaseExpiresAt: null,
              lastError: "Maximum notification persistence attempts exceeded.",
              completedAt: now,
            },
            { transaction },
          );
          continue;
        }

        await event.update(
          {
            status: OutboxStatus.PROCESSING,
            attempts: event.attempts + 1,
            lockedBy: workerId,
            lockedAt: now,
            leaseExpiresAt: new Date(now.getTime() + lockMs),
            lastError: null,
          },
          { transaction },
        );
        claimed.push(event);
      }

      return claimed;
    }),
  );

const persistNotificationBatch = async (
  events: MealRequestNotificationOutbox[],
  workerId: string,
): Promise<void> => {
  if (events.length === 0) return;

  await withDeadlockRetry(() =>
    sequelize.transaction(async (transaction) => {
      const now = new Date();
      const adminIdByTenantId = new Map<number, number>();

      const getNotificationActorId = async (
        tenantId: number,
      ): Promise<number> => {
        const cachedAdminId = adminIdByTenantId.get(tenantId);

        if (cachedAdminId !== undefined) {
          return cachedAdminId;
        }

        const activeAdmin = await membershipRepository.findAnyActiveAdmin(
          tenantId,
          transaction,
        );

        if (!activeAdmin) {
          throw new Error(`No active admin found for tenant ${tenantId}.`);
        }

        adminIdByTenantId.set(tenantId, activeAdmin.userId);

        return activeAdmin.userId;
      };
      const eventIds = events.map((event) => event.id);

      const lockedEvents = await MealRequestNotificationOutbox.findAll({
        where: {
          id: { [Op.in]: eventIds },
          status: OutboxStatus.PROCESSING,
          lockedBy: workerId,
          leaseExpiresAt: { [Op.gt]: now },
        },
        order: [["id", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (lockedEvents.length !== events.length) {
        throw new Error("Meal notification persistence lease was lost.");
      }

      const notificationIdByEventKey = new Map<string, number>();

      for (const event of lockedEvents) {
        let notification = await NotificationModel.findOne({
          where: {
            sourceEventKey: event.eventKey,
          },
          attributes: ["id", "sourceEventKey", "deletedAt"],
          paranoid: false,
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!notification) {
          notification = await NotificationModel.create(
            {
              title: event.title,
              message: event.message,
              type: event.notificationType,
              sourceEventKey: event.eventKey,
              isRead: false,
              tenantId: event.tenantId,
              mealSessionId: event.mealSessionId,
              userId: event.userId,
              createdBy:
                event.actorId ?? (await getNotificationActorId(event.tenantId)),
            },
            {
              transaction,
              validate: true,
            },
          );
        } else if (notification.deletedAt) {
          await notification.restore({ transaction });
        }

        if (!notification.id) {
          throw new Error(
            `Notification ID was not available for outbox event ${event.eventKey}.`,
          );
        }

        notificationIdByEventKey.set(event.eventKey, notification.id);
      }

      for (const event of lockedEvents) {
        const notificationId = notificationIdByEventKey.get(event.eventKey);

        if (!notificationId) {
          throw new Error(
            `Notification for outbox event ${event.eventKey} was not persisted.`,
          );
        }

        const [updatedCount] = await MealRequestNotificationOutbox.update(
          {
            status: OutboxStatus.COMPLETED,
            notificationId,
            completedAt: now,
            lockedBy: null,
            lockedAt: null,
            leaseExpiresAt: null,
            lastError: null,
          },
          {
            where: {
              id: event.id,
              status: OutboxStatus.PROCESSING,
              lockedBy: workerId,
            },
            transaction,
          },
        );

        if (updatedCount !== 1) {
          throw new Error(
            `Meal notification outbox event ${event.eventKey} could not be completed.`,
          );
        }
      }
    }),
  );
};

const recordPersistenceFailure = async (
  eventIds: number[],
  workerId: string,
  error: unknown,
): Promise<void> => {
  if (eventIds.length === 0) return;

  const events = await MealRequestNotificationOutbox.findAll({
    where: {
      id: { [Op.in]: eventIds },
      status: OutboxStatus.PROCESSING,
      lockedBy: workerId,
    },
  });
  const message =
    error instanceof Error ? error.message.slice(0, 4_000) : "Unknown error";

  for (const event of events) {
    const terminal = event.attempts >= maxAttempts;
    await event.update({
      status: terminal ? OutboxStatus.FAILED : OutboxStatus.PENDING,
      availableAt: retryAt(event.attempts),
      lockedBy: null,
      lockedAt: null,
      leaseExpiresAt: null,
      lastError: message,
      completedAt: terminal ? new Date() : null,
    });
  }
};

const processPersistenceBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:${randomUUID()}`;
  const m = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "persistence",
  });
  let events: MealRequestNotificationOutbox[] = [];

  const startTime = Date.now();
  try {
    m.recordWorkerHeartbeat(workerId);
    events = await claimPersistenceBatch(workerId);
    if (events.length === 0) return;
    await persistNotificationBatch(events, workerId);
    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput("persistence", events.length, durationMs);
    recordJobCompleted("notification", { workerId, operation: "persistence" });
  } catch (error) {
    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput("persistence", 0, durationMs);
    recordJobFailed("notification", { workerId, operation: "persistence" });
    try {
      await recordPersistenceFailure(
        events.map((event) => event.id),
        workerId,
        error,
      );
    } catch (recordError) {
      logger.error(
        { error: recordError, originalError: error, workerId },
        "Failed to persist meal notification retry state",
      );
    }
    logger.error({ error, workerId }, "Meal notification persistence failed");
  }
};

const claimChannelBatch = async (
  channel: "realtime" | "push",
  workerId: string,
  limit: number,
): Promise<MealRequestNotificationOutbox[]> =>
  withDeadlockRetry(() =>
    sequelize.transaction(async (transaction) => {
      const now = new Date();
      const statusField =
        channel === "realtime" ? "realtimeStatus" : "pushStatus";
      const availableField =
        channel === "realtime" ? "realtimeAvailableAt" : "pushAvailableAt";
      const leaseField =
        channel === "realtime"
          ? "realtimeLeaseExpiresAt"
          : "pushLeaseExpiresAt";
      const attemptsField =
        channel === "realtime" ? "realtimeAttempts" : "pushAttempts";
      const lockedByField =
        channel === "realtime" ? "realtimeLockedBy" : "pushLockedBy";
      const lockedAtField =
        channel === "realtime" ? "realtimeLockedAt" : "pushLockedAt";
      const events = await MealRequestNotificationOutbox.findAll({
        where: {
          status: OutboxStatus.COMPLETED,
          notificationId: { [Op.ne]: null },
          [Op.or]: [
            {
              [statusField]: ChannelStatus.PENDING,
              [availableField]: { [Op.lte]: now },
            },
            {
              [statusField]: ChannelStatus.PROCESSING,
              [leaseField]: { [Op.lte]: now },
            },
          ],
        },
        order: [["id", "ASC"]],
        limit,
        transaction,
        lock: transaction.LOCK.UPDATE,
        skipLocked: true,
      });

      const claimed: MealRequestNotificationOutbox[] = [];
      for (const event of events) {
        const attempts = event[attemptsField];
        if (attempts >= maxAttempts) {
          await event.update(
            {
              [statusField]: ChannelStatus.FAILED,
              [lockedByField]: null,
              [lockedAtField]: null,
              [leaseField]: null,
              [`${channel}LastError`]: `Maximum ${channel} delivery attempts exceeded.`,
            },
            { transaction },
          );
          continue;
        }

        await event.update(
          {
            [statusField]: ChannelStatus.PROCESSING,
            [attemptsField]: attempts + 1,
            [lockedByField]: workerId,
            [lockedAtField]: now,
            [leaseField]: new Date(now.getTime() + lockMs),
            [`${channel}LastError`]: null,
          },
          { transaction },
        );
        claimed.push(event);
      }
      return claimed;
    }),
  );

const renewChannelLease = (
  channel: "realtime" | "push",
  events: MealRequestNotificationOutbox[],
  workerId: string,
): (() => Promise<void>) => {
  const ids = events.map((event) => event.id);
  const statusField = channel === "realtime" ? "realtimeStatus" : "pushStatus";
  const ownerField =
    channel === "realtime" ? "realtimeLockedBy" : "pushLockedBy";
  const leaseField =
    channel === "realtime" ? "realtimeLeaseExpiresAt" : "pushLeaseExpiresAt";
  let renewal: Promise<void> | null = null;
  const timer = setInterval(
    () => {
      if (renewal) return;
      renewal = MealRequestNotificationOutbox.update(
        { [leaseField]: new Date(Date.now() + lockMs) },
        {
          where: {
            id: { [Op.in]: ids },
            [statusField]: ChannelStatus.PROCESSING,
            [ownerField]: workerId,
          },
        },
      )
        .then(([updated]) => {
          if (updated !== ids.length) {
            throw new Error(`Meal notification ${channel} lease was lost.`);
          }
        })
        .catch((error: unknown) => {
          logger.error(
            { error, workerId, channel },
            "Notification lease renewal failed",
          );
        })
        .finally(() => {
          renewal = null;
        });
    },
    Math.max(1_000, Math.floor(lockMs / 3)),
  );

  return async () => {
    clearInterval(timer);
    if (renewal) await renewal;
  };
};

const recordChannelFailure = async (
  channel: "realtime" | "push",
  events: MealRequestNotificationOutbox[],
  workerId: string,
  error: unknown,
): Promise<void> => {
  const statusField = channel === "realtime" ? "realtimeStatus" : "pushStatus";
  const ownerField =
    channel === "realtime" ? "realtimeLockedBy" : "pushLockedBy";
  const leaseField =
    channel === "realtime" ? "realtimeLeaseExpiresAt" : "pushLeaseExpiresAt";
  const availableField =
    channel === "realtime" ? "realtimeAvailableAt" : "pushAvailableAt";
  const attemptsField =
    channel === "realtime" ? "realtimeAttempts" : "pushAttempts";
  const completedField =
    channel === "realtime" ? "realtimeCompletedAt" : "pushCompletedAt";
  const lastErrorField =
    channel === "realtime" ? "realtimeLastError" : "pushLastError";
  const message =
    error instanceof Error ? error.message.slice(0, 4_000) : "Unknown error";

  for (const event of events) {
    const terminal = event[attemptsField] >= maxAttempts;
    await MealRequestNotificationOutbox.update(
      {
        [statusField]: terminal ? ChannelStatus.FAILED : ChannelStatus.PENDING,
        [availableField]: retryAt(event[attemptsField]),
        [ownerField]: null,
        [leaseField]: null,
        [lastErrorField]: message,
        [completedField]: terminal ? new Date() : null,
      },
      {
        where: {
          id: event.id,
          [statusField]: ChannelStatus.PROCESSING,
          [ownerField]: workerId,
        },
      },
    );
  }
};

const processRealtimeBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:realtime:${randomUUID()}`;
  const m = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "realtime",
  });
  const events = await claimChannelBatch("realtime", workerId, batchSize);
  if (events.length === 0) return;
  const stopRenewal = renewChannelLease("realtime", events, workerId);

  const startTime = Date.now();
  try {
    m.recordWorkerHeartbeat(workerId);
    emitMealNotificationInvalidations(events, (payload) => {
      socketService.emitToMealSession(
        payload.tenantId,
        payload.mealSessionId,
        SocketEvent.DATA_UPDATED,
        payload,
      );
    });
    emitMealApprovalDomainInvalidations(events, (payload) => {
      socketService.emitToTenant(
        payload.tenantId,
        SocketEvent.DATA_UPDATED,
        payload,
      );
    });

    const now = new Date();
    for (const event of events) {
      const [updated] = await MealRequestNotificationOutbox.update(
        {
          realtimeStatus: ChannelStatus.COMPLETED,
          realtimeCompletedAt: now,
          realtimeLockedBy: null,
          realtimeLockedAt: null,
          realtimeLeaseExpiresAt: null,
          realtimeLastError: null,
        },
        {
          where: {
            id: event.id,
            realtimeStatus: ChannelStatus.PROCESSING,
            realtimeLockedBy: workerId,
          },
        },
      );
      if (updated !== 1) throw new Error("Realtime event lease was lost.");
    }

    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput("realtime", events.length, durationMs);
    recordEventEmissionRate(events.length / (durationMs / 1000), { workerId });
    recordJobCompleted("notification", { workerId, operation: "realtime" });
  } catch (error) {
    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput("realtime", 0, durationMs);
    recordJobFailed("notification", { workerId, operation: "realtime" });
    await recordChannelFailure("realtime", events, workerId, error);
    logger.error(
      { error, workerId },
      "Meal notification realtime delivery failed",
    );
  } finally {
    await stopRenewal();
  }
};

const waitForPushSlot = async (): Promise<void> => {
  const intervalMs = 1_000 / env.MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND;
  const waitMs = Math.max(0, lastPushStartedAt + intervalMs - Date.now());
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  lastPushStartedAt = Date.now();
};

const processPushBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:push:${randomUUID()}`;
  const m = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "push",
  });
  const events = await claimChannelBatch("push", workerId, 1);
  if (events.length === 0) return;
  const stopRenewal = renewChannelLease("push", events, workerId);
  const failedEvents: MealRequestNotificationOutbox[] = [];

  const startTime = Date.now();
  try {
    m.recordWorkerHeartbeat(workerId);
    for (const event of events) {
      await waitForPushSlot();
      const result = await pushService.sendToUser(event.userId, {
        title: event.title,
        body: event.message,
        type: event.notificationType,
        url: "/meal-request",
        tenantId: event.tenantId,
        mealSessionId: event.mealSessionId,
        ...(event.notificationId !== null
          ? { notificationId: event.notificationId }
          : {}),
      });

      if (shouldRetryMealNotificationPush(result)) failedEvents.push(event);
      else {
        const [updated] = await MealRequestNotificationOutbox.update(
          {
            pushStatus: ChannelStatus.COMPLETED,
            pushCompletedAt: new Date(),
            pushLockedBy: null,
            pushLockedAt: null,
            pushLeaseExpiresAt: null,
            pushLastError: null,
          },
          {
            where: {
              id: event.id,
              pushStatus: ChannelStatus.PROCESSING,
              pushLockedBy: workerId,
            },
          },
        );
        if (updated !== 1) throw new Error("Push event lease was lost.");
      }
    }

    if (failedEvents.length > 0) {
      await recordChannelFailure(
        "push",
        failedEvents,
        workerId,
        new Error("One or more push subscriptions rejected delivery."),
      );
    }

    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput(
      "push",
      events.length - failedEvents.length,
      durationMs,
    );
    recordJobCompleted("notification", { workerId, operation: "push" });
  } catch (error) {
    const durationMs = Date.now() - startTime;
    m.recordBatchThroughput("push", 0, durationMs);
    recordJobFailed("notification", { workerId, operation: "push" });
    const unresolved = events.filter(
      (event) => !failedEvents.some((failed) => failed.id === event.id),
    );
    await recordChannelFailure("push", unresolved, workerId, error);
    logger.error({ error, workerId }, "Meal notification push delivery failed");
  } finally {
    await stopRenewal();
  }
};

const startWorker = (
  name: string,
  processBatch: () => Promise<void>,
  concurrency: number,
): ReturnType<typeof cron.schedule> =>
  cron.schedule(
    `*/${Math.max(1, Math.ceil(env.MEAL_NOTIFICATION_POLL_INTERVAL_MS / 1_000))} * * * * *`,
    async () => {
      const running =
        name === "meal-notification-persistence"
          ? persistenceCycle
          : name === "meal-notification-push"
            ? pushCycle
            : realtimeCycle;
      if (running) return;
      const cycle = Promise.all(
        Array.from({ length: concurrency }, () => processBatch()),
      )
        .then(() => undefined)
        .catch((error: unknown) => {
          logger.error(
            { error, worker: name },
            "Meal notification worker failed",
          );
        })
        .finally(() => {
          if (name === "meal-notification-persistence") persistenceCycle = null;
          else if (name === "meal-notification-push") pushCycle = null;
          else realtimeCycle = null;
        });

      if (name === "meal-notification-persistence") persistenceCycle = cycle;
      else if (name === "meal-notification-push") pushCycle = cycle;
      else realtimeCycle = cycle;
      await cycle;
    },
    { name, noOverlap: true },
  );

export const startMealNotificationPersistenceWorker = (): void => {
  if (persistenceTask) return;
  persistenceTask = startWorker(
    "meal-notification-persistence",
    processPersistenceBatch,
    env.MEAL_NOTIFICATION_WORKER_CONCURRENCY,
  );
};

export const startMealNotificationPushWorker = (): void => {
  if (pushTask) return;
  pushTask = startWorker(
    "meal-notification-push",
    processPushBatch,
    env.MEAL_NOTIFICATION_PUSH_CONCURRENCY,
  );
};

export const startMealNotificationRealtimeWorker = (): void => {
  if (realtimeTask) return;
  realtimeTask = startWorker(
    "meal-notification-realtime",
    processRealtimeBatch,
    env.MEAL_NOTIFICATION_WORKER_CONCURRENCY,
  );
};

const stopWorker = async (
  task: ReturnType<typeof cron.schedule> | null,
  cycle: Promise<void> | null,
): Promise<void> => {
  task?.stop();
  if (cycle) await cycle;
};

export const stopMealNotificationPersistenceWorker =
  async (): Promise<void> => {
    const task = persistenceTask;
    persistenceTask = null;
    await stopWorker(task, persistenceCycle);
  };

export const stopMealNotificationPushWorker = async (): Promise<void> => {
  const task = pushTask;
  pushTask = null;
  await stopWorker(task, pushCycle);
};

export const stopMealNotificationRealtimeWorker = async (): Promise<void> => {
  const task = realtimeTask;
  realtimeTask = null;
  await stopWorker(task, realtimeCycle);
};
