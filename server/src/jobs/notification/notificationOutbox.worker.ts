import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import cron from "node-cron";
import { Op, QueryTypes } from "sequelize";
import type { Transaction } from "sequelize";

import sequelize from "@/configs/db.js";
import { env } from "@/configs/env.js";
import {
  NotificationOutboxAudience,
  NotificationOutboxStatus as Status,
} from "@/modules/notification/notificationOutbox.constants.js";
import {
  getNotificationErrorMessage,
  getNotificationRetryDelayMs,
  getNotificationSourceEventKey,
  getNotificationUrl,
  runWithConcurrency,
  shouldRetryNotificationPush,
} from "@/modules/notification/notificationOutbox.logic.js";
import { NotificationOutbox } from "@/modules/notification/notificationOutbox.model.js";
import { waitForNotificationPushSlot } from "@/modules/notification/notificationPushRateLimiter.js";
import { Notification as NotificationModel } from "@/modules/notification/notification.model.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";
import { pushService } from "@/modules/pushSubscription/push.service.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { logger } from "@/utils/logger.js";
import {
  createScopedMetrics,
  recordEventEmissionRate,
  recordJobCompleted,
  recordJobFailed,
} from "@/utils/metrics.js";

type WorkerStage = "fanout" | "persistence" | "realtime" | "push";

const workerPrefix = `${hostname().slice(0, 32)}:${process.pid}`;
const batchSize = env.MEAL_NOTIFICATION_BATCH_SIZE;
const workerConcurrency = env.MEAL_NOTIFICATION_WORKER_CONCURRENCY;
const pushConcurrency = env.MEAL_NOTIFICATION_PUSH_CONCURRENCY;
const pushDeliveryConcurrency =
  env.MEAL_NOTIFICATION_PUSH_DELIVERY_CONCURRENCY;
const maxAttempts = env.MEAL_NOTIFICATION_MAX_ATTEMPTS;
const lockMs = env.MEAL_NOTIFICATION_LOCK_SECONDS * 1_000;
const pollIntervalMs = env.MEAL_NOTIFICATION_POLL_INTERVAL_MS;

const retryAt = (attempt: number): Date =>
  new Date(Date.now() + getNotificationRetryDelayMs(attempt));

const getFairCandidateIds = async (
  stage: WorkerStage,
  now: Date,
  transaction: Transaction,
): Promise<number[]> => {
  const stageConfig = {
    fanout: {
      statusColumn: "fanout_status",
      availableColumn: "fanout_available_at",
      leaseColumn: "fanout_lease_expires_at",
      stagePredicate: "audience = 'active_tenant_members'",
    },
    persistence: {
      statusColumn: "persistence_status",
      availableColumn: "persistence_available_at",
      leaseColumn: "persistence_lease_expires_at",
      stagePredicate: "audience = 'user' AND user_id IS NOT NULL",
    },
    realtime: {
      statusColumn: "realtime_status",
      availableColumn: "realtime_available_at",
      leaseColumn: "realtime_lease_expires_at",
      stagePredicate:
        "audience = 'user' AND user_id IS NOT NULL AND persistence_status = 'completed'",
    },
    push: {
      statusColumn: "push_status",
      availableColumn: "push_available_at",
      leaseColumn: "push_lease_expires_at",
      stagePredicate:
        "audience = 'user' AND user_id IS NOT NULL AND persistence_status = 'completed'",
    },
  }[stage];

  const rows = await sequelize.query<{ id: number | string }>(
    `
      SELECT id
      FROM (
        SELECT
          id,
          tenant_id,
          ROW_NUMBER() OVER (
            PARTITION BY tenant_id
            ORDER BY
              CASE
                WHEN ${stageConfig.statusColumn} = 'pending'
                  THEN ${stageConfig.availableColumn}
                ELSE ${stageConfig.leaseColumn}
              END,
              id
          ) AS tenant_rank
        FROM notification_outbox
        WHERE ${stageConfig.stagePredicate}
          AND (
            (${stageConfig.statusColumn} = 'pending'
              AND ${stageConfig.availableColumn} <= :now)
            OR
            (${stageConfig.statusColumn} = 'processing'
              AND ${stageConfig.leaseColumn} <= :now)
          )
      ) AS fair_candidates
      WHERE tenant_rank <= :perTenantLimit
      ORDER BY tenant_rank ASC, id ASC
      LIMIT :batchLimit
    `,
    {
      replacements: {
        now,
        perTenantLimit: batchSize,
        batchLimit: batchSize,
      },
      type: QueryTypes.SELECT,
      transaction,
    },
  );

  return rows.map(({ id }) => Number(id));
};

const getStageConditions = (
  stage: WorkerStage,
  now: Date,
): Record<string | symbol, unknown> => {
  if (stage === "fanout") {
    return {
      audience: NotificationOutboxAudience.ACTIVE_TENANT_MEMBERS,
      [Op.or]: [
        { fanoutStatus: Status.PENDING, fanoutAvailableAt: { [Op.lte]: now } },
        {
          fanoutStatus: Status.PROCESSING,
          fanoutLeaseExpiresAt: { [Op.lte]: now },
        },
      ],
    };
  }

  if (stage === "persistence") {
    return {
      audience: NotificationOutboxAudience.USER,
      userId: { [Op.ne]: null },
      [Op.or]: [
        {
          persistenceStatus: Status.PENDING,
          persistenceAvailableAt: { [Op.lte]: now },
        },
        {
          persistenceStatus: Status.PROCESSING,
          persistenceLeaseExpiresAt: { [Op.lte]: now },
        },
      ],
    };
  }

  const statusField = stage === "realtime" ? "realtimeStatus" : "pushStatus";
  const availableField =
    stage === "realtime" ? "realtimeAvailableAt" : "pushAvailableAt";
  const leaseField =
    stage === "realtime" ? "realtimeLeaseExpiresAt" : "pushLeaseExpiresAt";

  return {
    audience: NotificationOutboxAudience.USER,
    persistenceStatus: Status.COMPLETED,
    [Op.or]: [
      { [statusField]: Status.PENDING, [availableField]: { [Op.lte]: now } },
      { [statusField]: Status.PROCESSING, [leaseField]: { [Op.lte]: now } },
    ],
  };
};

const markStageFailed = async (
  event: NotificationOutbox,
  stage: WorkerStage,
  now: Date,
  transaction: Transaction,
): Promise<void> => {
  const message = `Maximum ${stage} attempts exceeded.`;
  if (stage === "fanout") {
    await event.update(
      {
        fanoutStatus: Status.FAILED,
        fanoutLockedBy: null,
        fanoutLockedAt: null,
        fanoutLeaseExpiresAt: null,
        fanoutLastError: message,
        fanoutCompletedAt: now,
      },
      { transaction },
    );
    return;
  }

  if (stage === "persistence") {
    await event.update(
      {
        persistenceStatus: Status.FAILED,
        persistenceLockedBy: null,
        persistenceLockedAt: null,
        persistenceLeaseExpiresAt: null,
        persistenceLastError: message,
        persistenceCompletedAt: now,
        realtimeStatus: Status.SKIPPED,
        realtimeLastError: "Notification persistence failed.",
        realtimeCompletedAt: now,
        pushStatus: Status.SKIPPED,
        pushLastError: "Notification persistence failed.",
        pushCompletedAt: now,
      },
      { transaction },
    );
    return;
  }

  if (stage === "realtime") {
    await event.update(
      {
        realtimeStatus: Status.FAILED,
        realtimeLockedBy: null,
        realtimeLockedAt: null,
        realtimeLeaseExpiresAt: null,
        realtimeLastError: message,
        realtimeCompletedAt: now,
      },
      { transaction },
    );
    return;
  }

  await event.update(
    {
      pushStatus: Status.FAILED,
      pushLockedBy: null,
      pushLockedAt: null,
      pushLeaseExpiresAt: null,
      pushLastError: message,
      pushCompletedAt: now,
    },
    { transaction },
  );
};

const markStageClaimed = async (
  event: NotificationOutbox,
  stage: WorkerStage,
  workerId: string,
  now: Date,
  transaction: Transaction,
): Promise<void> => {
  const leaseExpiresAt = new Date(now.getTime() + lockMs);
  if (stage === "fanout") {
    await event.update(
      {
        fanoutStatus: Status.PROCESSING,
        fanoutAttempts: event.fanoutAttempts + 1,
        fanoutLockedBy: workerId,
        fanoutLockedAt: now,
        fanoutLeaseExpiresAt: leaseExpiresAt,
        fanoutLastError: null,
      },
      { transaction },
    );
    return;
  }
  if (stage === "persistence") {
    await event.update(
      {
        persistenceStatus: Status.PROCESSING,
        persistenceAttempts: event.persistenceAttempts + 1,
        persistenceLockedBy: workerId,
        persistenceLockedAt: now,
        persistenceLeaseExpiresAt: leaseExpiresAt,
        persistenceLastError: null,
      },
      { transaction },
    );
    return;
  }
  if (stage === "realtime") {
    await event.update(
      {
        realtimeStatus: Status.PROCESSING,
        realtimeAttempts: event.realtimeAttempts + 1,
        realtimeLockedBy: workerId,
        realtimeLockedAt: now,
        realtimeLeaseExpiresAt: leaseExpiresAt,
        realtimeLastError: null,
      },
      { transaction },
    );
    return;
  }
  await event.update(
    {
      pushStatus: Status.PROCESSING,
      pushAttempts: event.pushAttempts + 1,
      pushLockedBy: workerId,
      pushLockedAt: now,
      pushLeaseExpiresAt: leaseExpiresAt,
      pushLastError: null,
    },
    { transaction },
  );
};

const getStageAttempts = (
  event: NotificationOutbox,
  stage: WorkerStage,
): number => {
  if (stage === "fanout") return event.fanoutAttempts;
  if (stage === "persistence") return event.persistenceAttempts;
  if (stage === "realtime") return event.realtimeAttempts;
  return event.pushAttempts;
};

const claimBatch = async (
  stage: WorkerStage,
  workerId: string,
): Promise<NotificationOutbox[]> =>
  sequelize.transaction(async (transaction) => {
    const now = new Date();
    const candidateIds = await getFairCandidateIds(stage, now, transaction);
    if (candidateIds.length === 0) return [];

    const events = await NotificationOutbox.findAll({
      where: {
        id: { [Op.in]: candidateIds },
        ...getStageConditions(stage, now),
      },
      order: [["id", "ASC"]],
      limit: batchSize,
      transaction,
      lock: transaction.LOCK.UPDATE,
      skipLocked: true,
    });

    const claimed: NotificationOutbox[] = [];
    for (const event of events) {
      const attempts = getStageAttempts(event, stage);
      if (attempts >= maxAttempts) {
        logger.error(
          {
            outboxId: event.id,
            tenantId: event.tenantId,
            stage,
            attempts,
          },
          "Notification outbox event exhausted its retry limit",
        );
        await markStageFailed(event, stage, now, transaction);
        continue;
      }

      await markStageClaimed(event, stage, workerId, now, transaction);
      claimed.push(event);
    }

    return claimed;
  });

const recordStageFailure = async (
  events: NotificationOutbox[],
  stage: WorkerStage,
  workerId: string,
  error: unknown,
): Promise<void> => {
  const message = getNotificationErrorMessage(error);
  const now = new Date();
  for (const event of events) {
    const attempts = getStageAttempts(event, stage);
    const terminal = attempts >= maxAttempts;
    const availableAt = retryAt(attempts);
    if (stage === "fanout") {
      await NotificationOutbox.update(
        {
          fanoutStatus: terminal ? Status.FAILED : Status.PENDING,
          fanoutAvailableAt: availableAt,
          fanoutLockedBy: null,
          fanoutLockedAt: null,
          fanoutLeaseExpiresAt: null,
          fanoutLastError: message,
          fanoutCompletedAt: terminal ? now : null,
        },
        {
          where: {
            id: event.id,
            fanoutStatus: Status.PROCESSING,
            fanoutLockedBy: workerId,
          },
        },
      );
      continue;
    }
    if (stage === "persistence") {
      await NotificationOutbox.update(
        {
          persistenceStatus: terminal ? Status.FAILED : Status.PENDING,
          persistenceAvailableAt: availableAt,
          persistenceLockedBy: null,
          persistenceLockedAt: null,
          persistenceLeaseExpiresAt: null,
          persistenceLastError: message,
          persistenceCompletedAt: terminal ? now : null,
          ...(terminal && {
            realtimeStatus: Status.SKIPPED,
            realtimeLastError: "Notification persistence failed.",
            realtimeCompletedAt: now,
            pushStatus: Status.SKIPPED,
            pushLastError: "Notification persistence failed.",
            pushCompletedAt: now,
          }),
        },
        {
          where: {
            id: event.id,
            persistenceStatus: Status.PROCESSING,
            persistenceLockedBy: workerId,
          },
        },
      );
      continue;
    }
    if (stage === "realtime") {
      await NotificationOutbox.update(
        {
          realtimeStatus: terminal ? Status.FAILED : Status.PENDING,
          realtimeAvailableAt: availableAt,
          realtimeLockedBy: null,
          realtimeLockedAt: null,
          realtimeLeaseExpiresAt: null,
          realtimeLastError: message,
          realtimeCompletedAt: terminal ? now : null,
        },
        {
          where: {
            id: event.id,
            realtimeStatus: Status.PROCESSING,
            realtimeLockedBy: workerId,
          },
        },
      );
      continue;
    }
    await NotificationOutbox.update(
      {
        pushStatus: terminal ? Status.FAILED : Status.PENDING,
        pushAvailableAt: availableAt,
        pushLockedBy: null,
        pushLockedAt: null,
        pushLeaseExpiresAt: null,
        pushLastError: message,
        pushCompletedAt: terminal ? now : null,
      },
      {
        where: {
          id: event.id,
          pushStatus: Status.PROCESSING,
          pushLockedBy: workerId,
        },
      },
    );
  }
};

const processFanoutEvent = async (
  claimedEvent: NotificationOutbox,
  workerId: string,
): Promise<void> => {
  await sequelize.transaction(async (transaction) => {
    const now = new Date();
    const event = await NotificationOutbox.findOne({
      where: {
        id: claimedEvent.id,
        fanoutStatus: Status.PROCESSING,
        fanoutLockedBy: workerId,
        fanoutLeaseExpiresAt: { [Op.gt]: now },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!event) return;

    const members = await membershipRepository.findActiveMembersAfterId(
      event.tenantId,
      event.fanoutCursorMembershipId,
      batchSize,
      transaction,
    );
    if (members.length > 0) {
      const recipients = members.map((member) => ({
        eventKey: `notification-fanout:${event.id}:${member.userId}`,
        parentEventId: event.id,
        audience: NotificationOutboxAudience.USER,
        tenantId: event.tenantId,
        mealSessionId: event.mealSessionId,
        userId: member.userId,
        createdBy: event.createdBy,
        notificationType: event.notificationType,
        title: event.title,
        message: event.message,
        dataUpdatedResource: event.dataUpdatedResource,
        dataUpdatedAction: event.dataUpdatedAction,
        fanoutCursorMembershipId: null,
        fanoutStatus: Status.COMPLETED,
        fanoutAttempts: 0,
        fanoutAvailableAt: now,
        fanoutLockedBy: null,
        fanoutLockedAt: null,
        fanoutLeaseExpiresAt: null,
        fanoutLastError: null,
        fanoutCompletedAt: now,
        persistenceStatus: Status.PENDING,
        persistenceAttempts: 0,
        persistenceAvailableAt: now,
        persistenceLockedBy: null,
        persistenceLockedAt: null,
        persistenceLeaseExpiresAt: null,
        notificationId: null,
        persistenceLastError: null,
        persistenceCompletedAt: null,
        realtimeStatus: Status.PENDING,
        realtimeAttempts: 0,
        realtimeAvailableAt: now,
        realtimeLockedBy: null,
        realtimeLockedAt: null,
        realtimeLeaseExpiresAt: null,
        realtimeLastError: null,
        realtimeCompletedAt: null,
        pushStatus: Status.PENDING,
        pushAttempts: 0,
        pushAvailableAt: now,
        pushLockedBy: null,
        pushLockedAt: null,
        pushLeaseExpiresAt: null,
        pushLastError: null,
        pushCompletedAt: null,
        createdAt: now,
        updatedAt: now,
      }));

      await NotificationOutbox.bulkCreate(recipients, {
        transaction,
        validate: true,
        ignoreDuplicates: true,
      });
    }

    const hasMorePotentialMembers = members.length === batchSize;
    const lastMembershipId = members.at(-1)?.id ?? null;
    const updated = await NotificationOutbox.update(
      {
        fanoutCursorMembershipId:
          lastMembershipId ?? event.fanoutCursorMembershipId,
        fanoutStatus: hasMorePotentialMembers
          ? Status.PENDING
          : Status.COMPLETED,
        fanoutAvailableAt: now,
        fanoutLockedBy: null,
        fanoutLockedAt: null,
        fanoutLeaseExpiresAt: null,
        fanoutLastError: null,
        fanoutCompletedAt: hasMorePotentialMembers ? null : now,
      },
      {
        where: {
          id: event.id,
          fanoutStatus: Status.PROCESSING,
          fanoutLockedBy: workerId,
        },
        transaction,
      },
    );
    if (updated[0] !== 1) {
      throw new Error(`Notification fan-out lease was lost for ${event.id}.`);
    }
  });
};

const processFanoutBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:fanout:${randomUUID()}`;
  const metrics = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "fanout",
  });
  let events: NotificationOutbox[] = [];
  const startedAt = Date.now();
  try {
    metrics.recordWorkerHeartbeat(workerId);
    events = await claimBatch("fanout", workerId);
    if (events.length === 0) return;
    for (const event of events) {
      try {
        await processFanoutEvent(event, workerId);
      } catch (error) {
        await recordStageFailure([event], "fanout", workerId, error);
        logger.error(
          { error, workerId, outboxId: event.id },
          "Notification fan-out event failed",
        );
      }
    }
    metrics.recordBatchThroughput(
      "notification",
      events.length,
      Math.max(1, Date.now() - startedAt),
    );
    recordJobCompleted("notification", { workerId, operation: "fanout" });
  } catch (error) {
    recordJobFailed("notification", { workerId, operation: "fanout" });
    await recordStageFailure(events, "fanout", workerId, error);
    logger.error({ error, workerId }, "Notification fan-out worker failed");
  }
};

const persistBatch = async (
  events: NotificationOutbox[],
  workerId: string,
): Promise<void> => {
  await sequelize.transaction(async (transaction) => {
    const now = new Date();
    const lockedEvents = await NotificationOutbox.findAll({
      where: {
        id: { [Op.in]: events.map((event) => event.id) },
        persistenceStatus: Status.PROCESSING,
        persistenceLockedBy: workerId,
        persistenceLeaseExpiresAt: { [Op.gt]: now },
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (lockedEvents.length !== events.length) {
      throw new Error("Notification persistence lease was lost.");
    }

    const membershipPairs = lockedEvents.map((event) => ({
      tenantId: event.tenantId,
      userId: event.userId!,
    }));
    const activeMemberships =
      await membershipRepository.findActiveMembershipsForRecipients(
        membershipPairs,
        transaction,
      );
    const activeMemberKeys = new Set(
      activeMemberships.map((member) => `${member.tenantId}:${member.userId}`),
    );
    const persistableEvents = lockedEvents.filter((event) =>
      activeMemberKeys.has(`${event.tenantId}:${event.userId}`),
    );
    const skippedEvents = lockedEvents.filter(
      (event) => !persistableEvents.includes(event),
    );

    const sourceKeys = persistableEvents.map((event) =>
      getNotificationSourceEventKey(event.id),
    );
    let sourceNotifications =
      sourceKeys.length === 0
        ? []
        : await NotificationModel.findAll({
            where: { sourceEventKey: { [Op.in]: sourceKeys } },
            paranoid: false,
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
    const notificationBySourceKey = new Map(
      sourceNotifications.map((notification) => [
        notification.sourceEventKey,
        notification,
      ]),
    );

    const missingEvents = persistableEvents.filter(
      (event) =>
        !notificationBySourceKey.has(getNotificationSourceEventKey(event.id)),
    );
    if (missingEvents.length > 0) {
      await NotificationModel.bulkCreate(
        missingEvents.map((event) => ({
          title: event.title,
          message: event.message,
          type: event.notificationType,
          sourceEventKey: getNotificationSourceEventKey(event.id),
          isRead: false,
          tenantId: event.tenantId,
          mealSessionId: event.mealSessionId,
          userId: event.userId!,
          createdBy: event.createdBy,
          createdAt: now,
          updatedAt: now,
        })),
        {
          transaction,
          validate: true,
          ignoreDuplicates: true,
        },
      );
      sourceNotifications = await NotificationModel.findAll({
        where: { sourceEventKey: { [Op.in]: sourceKeys } },
        paranoid: false,
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      for (const notification of sourceNotifications) {
        notificationBySourceKey.set(notification.sourceEventKey, notification);
      }
    }

    for (const event of persistableEvents) {
      const notification = notificationBySourceKey.get(
        getNotificationSourceEventKey(event.id),
      );
      if (
        !notification ||
        notification.tenantId !== event.tenantId ||
        notification.userId !== event.userId
      ) {
        throw new Error(
          `Persisted notification does not match outbox event ${event.id}.`,
        );
      }
      if (notification.deletedAt) {
        await notification.restore({ transaction });
      }

      const [updated] = await NotificationOutbox.update(
        {
          notificationId: notification.id,
          persistenceStatus: Status.COMPLETED,
          persistenceCompletedAt: now,
          persistenceLockedBy: null,
          persistenceLockedAt: null,
          persistenceLeaseExpiresAt: null,
          persistenceLastError: null,
        },
        {
          where: {
            id: event.id,
            persistenceStatus: Status.PROCESSING,
            persistenceLockedBy: workerId,
          },
          transaction,
        },
      );
      if (updated !== 1) {
        throw new Error(`Could not complete notification outbox ${event.id}.`);
      }
    }

    for (const event of skippedEvents) {
      const [updated] = await NotificationOutbox.update(
        {
          persistenceStatus: Status.SKIPPED,
          persistenceCompletedAt: now,
          persistenceLockedBy: null,
          persistenceLockedAt: null,
          persistenceLeaseExpiresAt: null,
          persistenceLastError:
            "Recipient is no longer an active tenant member.",
          realtimeStatus: Status.SKIPPED,
          realtimeCompletedAt: now,
          realtimeLastError: "Notification was not persisted.",
          pushStatus: Status.SKIPPED,
          pushCompletedAt: now,
          pushLastError: "Notification was not persisted.",
        },
        {
          where: {
            id: event.id,
            persistenceStatus: Status.PROCESSING,
            persistenceLockedBy: workerId,
          },
          transaction,
        },
      );
      if (updated !== 1) {
        throw new Error(`Could not skip notification outbox ${event.id}.`);
      }
    }
  });
};

const processPersistenceBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:persistence:${randomUUID()}`;
  const metrics = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "persistence",
  });
  let events: NotificationOutbox[] = [];
  const startedAt = Date.now();
  try {
    metrics.recordWorkerHeartbeat(workerId);
    events = await claimBatch("persistence", workerId);
    if (events.length === 0) return;
    await persistBatch(events, workerId);
    metrics.recordBatchThroughput(
      "persistence",
      events.length,
      Math.max(1, Date.now() - startedAt),
    );
    recordJobCompleted("notification", { workerId, operation: "persistence" });
  } catch (error) {
    recordJobFailed("notification", { workerId, operation: "persistence" });
    await recordStageFailure(events, "persistence", workerId, error);
    logger.error({ error, workerId }, "Notification persistence failed");
  }
};

type ChannelLeaseGuard = {
  assertOwned: () => Promise<void>;
  markCompleted: (eventId: number) => void;
  stop: () => Promise<void>;
};

const renewChannelLease = (
  stage: "realtime" | "push",
  events: NotificationOutbox[],
  workerId: string,
): ChannelLeaseGuard => {
  const activeIds = new Set(events.map((event) => event.id));
  let renewal: Promise<void> | null = null;
  let leaseError: Error | null = null;

  const verifyOwnership = async (): Promise<void> => {
    const ids = [...activeIds];
    if (ids.length === 0) return;

    const now = new Date();
    const ownedCount = await NotificationOutbox.count({
      where:
        stage === "realtime"
          ? {
              id: { [Op.in]: ids },
              realtimeStatus: Status.PROCESSING,
              realtimeLockedBy: workerId,
              realtimeLeaseExpiresAt: { [Op.gt]: now },
            }
          : {
              id: { [Op.in]: ids },
              pushStatus: Status.PROCESSING,
              pushLockedBy: workerId,
              pushLeaseExpiresAt: { [Op.gt]: now },
            },
    });

    if (ownedCount !== ids.length) {
      throw new Error(`Notification ${stage} lease was lost.`);
    }
  };

  const assertOwned = async (): Promise<void> => {
    if (renewal) await renewal;
    if (leaseError) throw leaseError;

    try {
      await verifyOwnership();
    } catch (error) {
      leaseError =
        error instanceof Error
          ? error
          : new Error(`Notification ${stage} lease ownership check failed.`);
      throw leaseError;
    }
  };

  const renew = async (): Promise<void> => {
    const ids = [...activeIds];
    if (ids.length === 0) return;

    const now = new Date();
    if (stage === "realtime") {
      await NotificationOutbox.update(
        { realtimeLeaseExpiresAt: new Date(now.getTime() + lockMs) },
        {
          where: {
            id: { [Op.in]: ids },
            realtimeStatus: Status.PROCESSING,
            realtimeLockedBy: workerId,
            realtimeLeaseExpiresAt: { [Op.gt]: now },
          },
        },
      );
    } else {
      await NotificationOutbox.update(
        { pushLeaseExpiresAt: new Date(now.getTime() + lockMs) },
        {
          where: {
            id: { [Op.in]: ids },
            pushStatus: Status.PROCESSING,
            pushLockedBy: workerId,
            pushLeaseExpiresAt: { [Op.gt]: now },
          },
        },
      );
    }

    await verifyOwnership();
  };

  const timer = setInterval(
    () => {
      if (renewal || leaseError) return;
      renewal = renew()
        .catch((error: unknown) => {
          leaseError =
            error instanceof Error
              ? error
              : new Error(`Notification ${stage} lease renewal failed.`);
          logger.error(
            { error, workerId, stage },
            "Notification lease renewal failed",
          );
        })
        .finally(() => {
          renewal = null;
        });
    },
    Math.max(1_000, Math.floor(lockMs / 3)),
  );

  return {
    assertOwned,
    markCompleted: (eventId) => activeIds.delete(eventId),
    stop: async () => {
      clearInterval(timer);
      if (renewal) await renewal;
    },
  };
};

const markChannelCompleted = async (
  event: NotificationOutbox,
  stage: "realtime" | "push",
  workerId: string,
  leaseGuard: ChannelLeaseGuard,
  skipped = false,
  skipReason = "Notification is no longer available.",
): Promise<void> => {
  await leaseGuard.assertOwned();
  const now = new Date();
  const status = skipped ? Status.SKIPPED : Status.COMPLETED;
  const [updated] =
    stage === "realtime"
      ? await NotificationOutbox.update(
          {
            realtimeStatus: status,
            realtimeCompletedAt: now,
            realtimeLockedBy: null,
            realtimeLockedAt: null,
            realtimeLeaseExpiresAt: null,
            realtimeLastError: skipped ? skipReason : null,
          },
          {
            where: {
              id: event.id,
              realtimeStatus: Status.PROCESSING,
              realtimeLockedBy: workerId,
              realtimeLeaseExpiresAt: { [Op.gt]: now },
            },
          },
        )
      : await NotificationOutbox.update(
          {
            pushStatus: status,
            pushCompletedAt: now,
            pushLockedBy: null,
            pushLockedAt: null,
            pushLeaseExpiresAt: null,
            pushLastError: skipped ? skipReason : null,
          },
          {
            where: {
              id: event.id,
              pushStatus: Status.PROCESSING,
              pushLockedBy: workerId,
              pushLeaseExpiresAt: { [Op.gt]: now },
            },
          },
        );
  if (updated !== 1) {
    throw new Error(`Notification ${stage} lease was lost for ${event.id}.`);
  }
  leaseGuard.markCompleted(event.id);
};

const findAvailableNotifications = async (
  events: NotificationOutbox[],
): Promise<Map<number, NotificationModel>> => {
  const notificationIds = events
    .map((event) => event.notificationId)
    .filter((id): id is number => id !== null);
  if (notificationIds.length === 0) return new Map();
  const notifications = await NotificationModel.findAll({
    where: { id: { [Op.in]: notificationIds } },
    paranoid: false,
  });
  return new Map(
    notifications.map((notification) => [notification.id, notification]),
  );
};

const processRealtimeBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:realtime:${randomUUID()}`;
  const metrics = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "realtime",
  });
  let events: NotificationOutbox[] = [];
  const startedAt = Date.now();
  try {
    metrics.recordWorkerHeartbeat(workerId);
    events = await claimBatch("realtime", workerId);
    if (events.length === 0) return;
    const leaseGuard = renewChannelLease("realtime", events, workerId);
    try {
      const notifications = await findAvailableNotifications(events);
      for (const event of events) {
        await leaseGuard.assertOwned();
        if (event.notificationId == null) {
          await markChannelCompleted(
            event,
            "realtime",
            workerId,
            leaseGuard,
            true,
          );
          continue;
        }
        const notification = notifications.get(event.notificationId);
        if (!notification || notification.deletedAt) {
          await markChannelCompleted(
            event,
            "realtime",
            workerId,
            leaseGuard,
            true,
          );
          continue;
        }
        if (
          event.userId == null ||
          notification.tenantId !== event.tenantId ||
          notification.userId !== event.userId
        ) {
          logger.error(
            {
              outboxId: event.id,
              tenantId: event.tenantId,
              userId: event.userId,
              notificationId: notification.id,
            },
            "Notification recipient mismatch; realtime delivery skipped",
          );
          await markChannelCompleted(
            event,
            "realtime",
            workerId,
            leaseGuard,
            true,
            "Notification recipient did not match the outbox event.",
          );
          continue;
        }

        await leaseGuard.assertOwned();
        if (event.notificationType === "ROLE_UPDATED") {
          socketService.emitToUser(
            event.userId!,
            SocketEvent.NOTIFICATION,
            notification,
          );
        } else {
          socketService.emitToTenantUser(
            event.tenantId,
            event.userId!,
            SocketEvent.NOTIFICATION,
            notification,
          );
        }
        if (event.dataUpdatedResource && event.dataUpdatedAction) {
          socketService.emitToTenantUser(
            event.tenantId,
            event.userId!,
            SocketEvent.DATA_UPDATED,
            {
              resource: event.dataUpdatedResource,
              action: event.dataUpdatedAction,
              tenantId: event.tenantId,
              userId: event.userId,
              ...(event.mealSessionId !== null
                ? { mealSessionId: event.mealSessionId }
                : {}),
            },
          );
        }
        await markChannelCompleted(event, "realtime", workerId, leaseGuard);
      }
      metrics.recordBatchThroughput(
        "realtime",
        events.length,
        Math.max(1, Date.now() - startedAt),
      );
      recordEventEmissionRate(
        events.length / Math.max(0.001, (Date.now() - startedAt) / 1_000),
        { workerId },
      );
      recordJobCompleted("notification", { workerId, operation: "realtime" });
    } finally {
      await leaseGuard.stop();
    }
  } catch (error) {
    recordJobFailed("notification", { workerId, operation: "realtime" });
    await recordStageFailure(events, "realtime", workerId, error);
    logger.error({ error, workerId }, "Notification realtime delivery failed");
  }
};

const processPushBatch = async (): Promise<void> => {
  const workerId = `${workerPrefix}:push:${randomUUID()}`;
  const metrics = createScopedMetrics({
    workerId,
    jobType: "notification",
    operation: "push",
  });
  let events: NotificationOutbox[] = [];
  const startedAt = Date.now();
  try {
    metrics.recordWorkerHeartbeat(workerId);
    events = await claimBatch("push", workerId);
    if (events.length === 0) return;
    const leaseGuard = renewChannelLease("push", events, workerId);
    let delivered = 0;
    try {
      const notifications = await findAvailableNotifications(events);
      await runWithConcurrency(
        events,
        pushDeliveryConcurrency,
        async (event) => {
          await leaseGuard.assertOwned();
          const notification =
            event.notificationId == null
              ? undefined
              : notifications.get(event.notificationId);
          if (!notification || notification.deletedAt) {
            await markChannelCompleted(
              event,
              "push",
              workerId,
              leaseGuard,
              true,
            );
            return;
          }
          if (
            event.userId == null ||
            notification.tenantId !== event.tenantId ||
            notification.userId !== event.userId
          ) {
            logger.error(
              {
                outboxId: event.id,
                tenantId: event.tenantId,
                userId: event.userId,
                notificationId: notification.id,
              },
              "Notification recipient mismatch; push delivery skipped",
            );
            await markChannelCompleted(
              event,
              "push",
              workerId,
              leaseGuard,
              true,
              "Notification recipient did not match the outbox event.",
            );
            return;
          }

          await waitForNotificationPushSlot();
          await leaseGuard.assertOwned();
          const result = await pushService.sendToUser(event.userId!, {
            title: event.title,
            body: event.message,
            type: event.notificationType,
            url: getNotificationUrl(event.notificationType),
            tenantId: event.tenantId,
            mealSessionId: event.mealSessionId,
            notificationId: notification.id,
          });

          if (result.disabled) {
            await markChannelCompleted(
              event,
              "push",
              workerId,
              leaseGuard,
              true,
              "Web push is disabled. Set PUSH_ENABLED=true and configure VAPID keys.",
            );
            return;
          }

          if (result.attempted === 0) {
            await markChannelCompleted(
              event,
              "push",
              workerId,
              leaseGuard,
              true,
              "User has no active push subscription.",
            );
            return;
          }
          if (shouldRetryNotificationPush(result)) {
            throw new Error("One or more push subscriptions rejected delivery.");
          }
          await markChannelCompleted(event, "push", workerId, leaseGuard);
          delivered += 1;
        },
      );
      metrics.recordBatchThroughput(
        "push",
        delivered,
        Math.max(1, Date.now() - startedAt),
      );
      recordJobCompleted("notification", { workerId, operation: "push" });
    } finally {
      await leaseGuard.stop();
    }
  } catch (error) {
    recordJobFailed("notification", { workerId, operation: "push" });
    await recordStageFailure(events, "push", workerId, error);
    logger.error({ error, workerId }, "Notification push delivery failed");
  }
};

const processBatch = async (stage: WorkerStage): Promise<void> => {
  if (stage === "fanout") return processFanoutBatch();
  if (stage === "persistence") return processPersistenceBatch();
  if (stage === "realtime") return processRealtimeBatch();
  return processPushBatch();
};

type WorkerSlot = {
  task: ReturnType<typeof cron.schedule> | null;
  cycle: Promise<void> | null;
};

const workers: Record<WorkerStage, WorkerSlot> = {
  fanout: { task: null, cycle: null },
  persistence: { task: null, cycle: null },
  realtime: { task: null, cycle: null },
  push: { task: null, cycle: null },
};

const startWorker = (stage: WorkerStage, concurrency: number): void => {
  const worker = workers[stage];
  if (worker.task) return;
  worker.task = cron.schedule(
    `*/${Math.max(1, Math.ceil(pollIntervalMs / 1_000))} * * * * *`,
    async () => {
      if (worker.cycle) return;
      const cycle = Promise.all(
        Array.from({ length: concurrency }, () => processBatch(stage)),
      )
        .then(() => undefined)
        .catch((error: unknown) => {
          logger.error({ error, stage }, "Notification worker cycle failed");
        })
        .finally(() => {
          worker.cycle = null;
        });
      worker.cycle = cycle;
      await cycle;
    },
    { name: `notification-outbox-${stage}-worker`, noOverlap: true },
  );
};

export const startNotificationOutboxFanoutWorker = (): void =>
  startWorker("fanout", workerConcurrency);

export const startNotificationOutboxPersistenceWorker = (): void =>
  startWorker("persistence", workerConcurrency);

export const startNotificationOutboxRealtimeWorker = (): void =>
  startWorker("realtime", workerConcurrency);

export const startNotificationOutboxPushWorker = (): void =>
  startWorker("push", pushConcurrency);

const stopWorker = async (stage: WorkerStage): Promise<void> => {
  const worker = workers[stage];
  const task = worker.task;
  worker.task = null;
  task?.stop();
  if (worker.cycle) await worker.cycle;
};

export const stopNotificationOutboxWorkers = async (): Promise<void> => {
  await Promise.all(
    (Object.keys(workers) as WorkerStage[]).map((stage) => stopWorker(stage)),
  );
};
