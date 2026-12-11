import type { Transaction } from "sequelize";
import { Op, fn, col, where as seqWhere } from "sequelize";
import {
  NotificationOutboxAudience,
  NotificationOutboxStatus,
} from "./notificationOutbox.constants.js";
import { NotificationOutbox } from "./notificationOutbox.model.js";
import { Notification } from "./notification.model.js";
import { getNotificationSourceEventKey } from "./notificationOutbox.logic.js";
import { MealSession } from "@/modules/mealSession/mealSession.model.js";
import type {
  RealtimeActionType,
  RealtimeResourceType,
} from "@/socket/realtime.constant.js";

export interface EnqueueNotificationInput {
  eventKey: string;
  tenantId: number;
  mealSessionId: number | null;
  createdBy: number | null;
  notificationType: string;
  title: string;
  message: string;
  dataUpdatedResource?: RealtimeResourceType | null;
  dataUpdatedAction?: RealtimeActionType | null;
  transaction?: Transaction | null;
}

export interface EnqueueUserNotificationInput extends EnqueueNotificationInput {
  userId: number;
  existingNotificationId?: number | null;
}

const assertPayloadMatches = (
  existing: NotificationOutbox,
  input: EnqueueNotificationInput & {
    audience: string;
    userId: number | null;
  },
): void => {
  const matches =
    existing.audience === input.audience &&
    existing.tenantId === input.tenantId &&
    existing.mealSessionId === input.mealSessionId &&
    existing.userId === input.userId &&
    existing.createdBy === input.createdBy &&
    existing.notificationType === input.notificationType &&
    existing.title === input.title &&
    existing.message === input.message &&
    existing.dataUpdatedResource === (input.dataUpdatedResource ?? null) &&
    existing.dataUpdatedAction === (input.dataUpdatedAction ?? null);

  if (!matches) {
    throw new Error(
      `Notification event key "${input.eventKey}" was reused with a different payload.`,
    );
  }
};

class NotificationOutboxRepository {
  private async assertMealSessionTenant(
    input: EnqueueNotificationInput,
  ): Promise<void> {
    if (input.mealSessionId === null) return;

    const mealSession = await MealSession.findOne({
      where: {
        id: input.mealSessionId,
        tenantId: input.tenantId,
      },
      transaction: input.transaction ?? null,
    });
    if (!mealSession) {
      throw new Error(
        `Meal session ${input.mealSessionId} does not belong to tenant ${input.tenantId}.`,
      );
    }
  }

  private validateEventKey(eventKey: string): void {
    if (
      !eventKey.trim() ||
      eventKey !== eventKey.trim() ||
      eventKey.length > 191
    ) {
      throw new Error("Notification event key must contain 1-191 characters.");
    }
  }

  async enqueueUser(input: EnqueueUserNotificationInput) {
    this.validateEventKey(input.eventKey);
    await this.assertMealSessionTenant(input);

    const now = new Date();
    const existingNotificationId = input.existingNotificationId ?? null;

    if (existingNotificationId !== null) {
      const notification = await Notification.findOne({
        where: {
          id: existingNotificationId,
          tenantId: input.tenantId,
          userId: input.userId,
        },
        paranoid: false,
        transaction: input.transaction ?? null,
      });

      if (!notification) {
        throw new Error(
          `Notification ${existingNotificationId} does not match the outbox tenant and recipient.`,
        );
      }
      if (
        notification.title !== input.title ||
        notification.message !== input.message ||
        notification.type !== input.notificationType ||
        notification.mealSessionId !== input.mealSessionId
      ) {
        throw new Error(
          `Notification ${existingNotificationId} does not match the outbox payload.`,
        );
      }
    }

    const [outbox, created] = await NotificationOutbox.findOrCreate({
      where: { eventKey: input.eventKey },
      defaults: {
        eventKey: input.eventKey,
        parentEventId: null,
        audience: NotificationOutboxAudience.USER,
        tenantId: input.tenantId,
        mealSessionId: input.mealSessionId,
        userId: input.userId,
        createdBy: input.createdBy,
        notificationType: input.notificationType,
        title: input.title,
        message: input.message,
        dataUpdatedResource: input.dataUpdatedResource ?? null,
        dataUpdatedAction: input.dataUpdatedAction ?? null,
        fanoutCursorMembershipId: null,
        fanoutStatus: NotificationOutboxStatus.COMPLETED,
        fanoutAttempts: 0,
        fanoutAvailableAt: now,
        fanoutLockedBy: null,
        fanoutLockedAt: null,
        fanoutLeaseExpiresAt: null,
        fanoutLastError: null,
        fanoutCompletedAt: now,
        persistenceStatus:
          existingNotificationId === null
            ? NotificationOutboxStatus.PENDING
            : NotificationOutboxStatus.COMPLETED,
        persistenceAttempts: 0,
        persistenceAvailableAt: now,
        persistenceLockedBy: null,
        persistenceLockedAt: null,
        persistenceLeaseExpiresAt: null,
        notificationId: existingNotificationId,
        persistenceLastError: null,
        persistenceCompletedAt: existingNotificationId === null ? null : now,
        realtimeStatus: NotificationOutboxStatus.PENDING,
        realtimeAttempts: 0,
        realtimeAvailableAt: now,
        realtimeLockedBy: null,
        realtimeLockedAt: null,
        realtimeLeaseExpiresAt: null,
        realtimeLastError: null,
        realtimeCompletedAt: null,
        pushStatus: NotificationOutboxStatus.PENDING,
        pushAttempts: 0,
        pushAvailableAt: now,
        pushLockedBy: null,
        pushLockedAt: null,
        pushLeaseExpiresAt: null,
        pushLastError: null,
        pushCompletedAt: null,
      },
      transaction: input.transaction ?? null,
    });

    if (!created) {
      assertPayloadMatches(outbox, {
        ...input,
        audience: NotificationOutboxAudience.USER,
        userId: input.userId,
      });
      if (
        existingNotificationId !== null &&
        outbox.notificationId !== existingNotificationId
      ) {
        throw new Error(
          `Notification event key "${input.eventKey}" references a different persisted notification.`,
        );
      }
    }

    if (existingNotificationId !== null) {
      const sourceEventKey = getNotificationSourceEventKey(outbox.id);
      const notification = await Notification.findOne({
        where: {
          id: existingNotificationId,
          tenantId: input.tenantId,
          userId: input.userId,
        },
        paranoid: false,
        transaction: input.transaction ?? null,
      });
      if (!notification) {
        throw new Error(
          `Notification ${existingNotificationId} disappeared while the outbox event was being created.`,
        );
      }
      if (
        notification.sourceEventKey !== null &&
        notification.sourceEventKey !== sourceEventKey
      ) {
        throw new Error(
          `Notification ${existingNotificationId} is already linked to another event.`,
        );
      }
      if (notification.sourceEventKey === null) {
        await notification.update(
          { sourceEventKey },
          {
            transaction: input.transaction ?? null,
          },
        );
      }
    }

    return outbox;
  }

  async enqueueUsers({
    eventKeyPrefix,
    tenantId,
    userIds,
    createdBy,
    mealSessionId,
    title,
    message,
    messageByUserId,
    notificationType,
  }: {
    eventKeyPrefix: string;
    tenantId: number;
    userIds: number[];
    createdBy: number;
    mealSessionId: number | null;
    title: string;
    message: string;
    messageByUserId?: (userId: number) => string;
    notificationType: string;
  }) {
    if (userIds.length === 0) return;

    const uniqueUserIds = [...new Set(userIds)];

    await this.assertMealSessionTenant({
      eventKey: `${eventKeyPrefix}:validation`,
      tenantId,
      mealSessionId,
      createdBy,
      notificationType,
      title,
      message,
    });

    const now = new Date();

    // Chunk করে insert করলে বড় SQL statement এড়ানো যায়।
    const chunkSize = 500;

    for (let i = 0; i < uniqueUserIds.length; i += chunkSize) {
      const batch = uniqueUserIds.slice(i, i + chunkSize);

      await NotificationOutbox.bulkCreate(
        batch.map((userId) => ({
          eventKey: `${eventKeyPrefix}:${userId}`,
          parentEventId: null,
          audience: NotificationOutboxAudience.USER,
          tenantId,
          mealSessionId,
          userId,
          createdBy,
          notificationType,
          title,
          message: messageByUserId?.(userId) ?? message,
          dataUpdatedResource: null,
          dataUpdatedAction: null,
          fanoutCursorMembershipId: null,
          fanoutStatus: NotificationOutboxStatus.COMPLETED,
          fanoutAttempts: 0,
          fanoutAvailableAt: now,
          fanoutLockedBy: null,
          fanoutLockedAt: null,
          fanoutLeaseExpiresAt: null,
          fanoutLastError: null,
          fanoutCompletedAt: now,
          persistenceStatus: NotificationOutboxStatus.PENDING,
          persistenceAttempts: 0,
          persistenceAvailableAt: now,
          persistenceLockedBy: null,
          persistenceLockedAt: null,
          persistenceLeaseExpiresAt: null,
          notificationId: null,
          persistenceLastError: null,
          persistenceCompletedAt: null,
          realtimeStatus: NotificationOutboxStatus.PENDING,
          realtimeAttempts: 0,
          realtimeAvailableAt: now,
          realtimeLockedBy: null,
          realtimeLockedAt: null,
          realtimeLeaseExpiresAt: null,
          realtimeLastError: null,
          realtimeCompletedAt: null,
          pushStatus: NotificationOutboxStatus.PENDING,
          pushAttempts: 0,
          pushAvailableAt: now,
          pushLockedBy: null,
          pushLockedAt: null,
          pushLeaseExpiresAt: null,
          pushLastError: null,
          pushCompletedAt: null,

          createdAt: now,
          updatedAt: now,
        })),
        {
          validate: true,
          ignoreDuplicates: true,
        },
      );
    }
  }

  async enqueueActiveTenantMembers(input: EnqueueNotificationInput) {
    this.validateEventKey(input.eventKey);
    await this.assertMealSessionTenant(input);

    const now = new Date();
    const [outbox, created] = await NotificationOutbox.findOrCreate({
      where: { eventKey: input.eventKey },
      defaults: {
        eventKey: input.eventKey,
        parentEventId: null,
        audience: NotificationOutboxAudience.ACTIVE_TENANT_MEMBERS,
        tenantId: input.tenantId,
        mealSessionId: input.mealSessionId,
        userId: null,
        createdBy: input.createdBy,
        notificationType: input.notificationType,
        title: input.title,
        message: input.message,
        dataUpdatedResource: input.dataUpdatedResource ?? null,
        dataUpdatedAction: input.dataUpdatedAction ?? null,
        fanoutCursorMembershipId: null,
        fanoutStatus: NotificationOutboxStatus.PENDING,
        fanoutAttempts: 0,
        fanoutAvailableAt: now,
        fanoutLockedBy: null,
        fanoutLockedAt: null,
        fanoutLeaseExpiresAt: null,
        fanoutLastError: null,
        fanoutCompletedAt: null,
        persistenceStatus: NotificationOutboxStatus.SKIPPED,
        persistenceAttempts: 0,
        persistenceAvailableAt: now,
        persistenceLockedBy: null,
        persistenceLockedAt: null,
        persistenceLeaseExpiresAt: null,
        notificationId: null,
        persistenceLastError: null,
        persistenceCompletedAt: now,
        realtimeStatus: NotificationOutboxStatus.SKIPPED,
        realtimeAttempts: 0,
        realtimeAvailableAt: now,
        realtimeLockedBy: null,
        realtimeLockedAt: null,
        realtimeLeaseExpiresAt: null,
        realtimeLastError: null,
        realtimeCompletedAt: now,
        pushStatus: NotificationOutboxStatus.SKIPPED,
        pushAttempts: 0,
        pushAvailableAt: now,
        pushLockedBy: null,
        pushLockedAt: null,
        pushLeaseExpiresAt: null,
        pushLastError: null,
        pushCompletedAt: now,
      },
      transaction: input.transaction ?? null,
    });

    if (!created) {
      assertPayloadMatches(outbox, {
        ...input,
        audience: NotificationOutboxAudience.ACTIVE_TENANT_MEMBERS,
        userId: null,
      });
    }

    return outbox;
  }

  /**
   * Find outbox records eligible for retention-based cleanup.
   *
   * Eligibility: all four delivery stages must be terminal (completed/failed/skipped)
   * and the latest completion timestamp must be older than `olderThan`.
   * Uses row-level locking with skipLocked to prevent concurrent cleanup conflicts.
   */
  async findEligibleForCleanup(options: {
    olderThan: Date;
    limit: number;
    isChild?: boolean;
    transaction?: Transaction;
  }): Promise<NotificationOutbox[]> {
    const terminalStatuses = [
      NotificationOutboxStatus.COMPLETED,
      NotificationOutboxStatus.FAILED,
      NotificationOutboxStatus.SKIPPED,
    ];

    const conditions: unknown[] = [
      { fanoutStatus: { [Op.in]: terminalStatuses } },
      { persistenceStatus: { [Op.in]: terminalStatuses } },
      { realtimeStatus: { [Op.in]: terminalStatuses } },
      { pushStatus: { [Op.in]: terminalStatuses } },
    ];

    if (options.isChild === true) {
      conditions.push({ parentEventId: { [Op.ne]: null } });
    } else if (options.isChild === false) {
      conditions.push({ parentEventId: null });
    }

    // Only records whose latest stage completion is older than the retention cutoff.
    conditions.push(
      seqWhere(
        fn(
          "GREATEST",
          col("fanout_completed_at"),
          col("persistence_completed_at"),
          col("realtime_completed_at"),
          col("push_completed_at"),
        ),
        { [Op.lte]: options.olderThan },
      ),
    );

    const queryOptions: any = {
      where: { [Op.and]: conditions },
      order: [["id", "ASC"]],
      limit: options.limit,
      skipLocked: true,
      transaction: options.transaction ?? null,
    };

    if (options.transaction) {
      queryOptions.lock = options.transaction.LOCK.UPDATE;
    } else {
      queryOptions.lock = true;
    }

    return NotificationOutbox.findAll(queryOptions);
  }

  /**
   * Find all child outbox records of a parent event.
   */
  async findChildrenByParent(
    parentEventId: number,
    transaction?: Transaction,
  ): Promise<NotificationOutbox[]> {
    return NotificationOutbox.findAll({
      where: { parentEventId },
      order: [["id", "ASC"]],
      transaction: transaction ?? null,
    });
  }

  /**
   * Delete outbox records by their IDs within an optional transaction.
   * Returns the number of deleted rows.
   */
  async deleteByIds(
    ids: number[],
    transaction?: Transaction,
  ): Promise<number> {
    if (ids.length === 0) return 0;
    const deletedCount = await NotificationOutbox.destroy({
      where: { id: { [Op.in]: ids } },
      transaction: transaction ?? null,
    });
    return deletedCount;
  }
}

export const notificationOutboxRepository = new NotificationOutboxRepository();
