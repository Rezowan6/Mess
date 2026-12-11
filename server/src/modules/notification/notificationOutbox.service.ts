import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import sequelize from "@/configs/db.js";
import type { Transaction } from "sequelize";
import { NotificationOutboxStatus as Status } from "@/modules/notification/notificationOutbox.constants.js";
import { NotificationOutbox } from "@/modules/notification/notificationOutbox.model.js";
import { notificationOutboxRepository } from "@/modules/notification/notificationOutbox.repository.js";

const DEFAULT_RETENTION_DAYS = 90;
const CLEANUP_BATCH_SIZE = 100;

const getRetentionDays = (): number => {
  const value = env.NOTIFICATION_OUTBOX_RETENTION_DAYS;
  return value ? Number(value) : DEFAULT_RETENTION_DAYS;
};

const getRetentionCutoff = (): Date =>
  new Date(Date.now() - getRetentionDays() * 24 * 60 * 60 * 1000);

/**
 * Check whether a single delivery stage status is terminal.
 */
const isTerminalStatus = (
  status: (typeof Status)[keyof typeof Status] | null | undefined,
): status is "completed" | "failed" | "skipped" => {
  return (
    status === Status.COMPLETED ||
    status === Status.FAILED ||
    status === Status.SKIPPED
  );
};

/**
 * NotificationOutboxService handles retention-based cleanup of outbox records.
 *
 * Cleanup rules:
 * - An outbox record is eligible only when all four delivery stages
 *   (fanout, persistence, realtime, push) are terminal (completed/failed/skipped).
 * - Retention period starts from the latest stage completion timestamp,
 *   not from createdAt.
 * - Child records are deleted before their parent.
 * - A parent is deleted only when none of its children are retained
 *   (non-terminal or not-yet-expired).
 * - All deletions are batch-based and transaction-safe.
 */
class NotificationOutboxService {
  private readonly batchSize: number;

  constructor(batchSize = CLEANUP_BATCH_SIZE) {
    this.batchSize = batchSize;
  }

  /**
   * Check whether all four delivery stages of an outbox record are terminal.
   */
  isAllStagesTerminal(event: NotificationOutbox): boolean {
    return (
      isTerminalStatus(event.fanoutStatus) &&
      isTerminalStatus(event.persistenceStatus) &&
      isTerminalStatus(event.realtimeStatus) &&
      isTerminalStatus(event.pushStatus)
    );
  }

  /**
   * Get the latest completion timestamp across all four delivery stages.
   * Returns null if no stage has a completion timestamp.
   */
  getLatestCompletionAt(event: NotificationOutbox): Date | null {
    const timestamps = [
      event.fanoutCompletedAt,
      event.persistenceCompletedAt,
      event.realtimeCompletedAt,
      event.pushCompletedAt,
    ].filter((t): t is Date => t !== null);

    if (timestamps.length === 0) return null;
    return new Date(Math.max(...timestamps.map((t) => t.getTime())));
  }

  /**
   * Check whether an outbox record is eligible for cleanup.
   * All stages must be terminal and the latest completion must be older than
   * the retention cutoff.
   */
  isEligibleForCleanup(event: NotificationOutbox): boolean {
    if (!this.isAllStagesTerminal(event)) return false;

    const latestCompletedAt = this.getLatestCompletionAt(event);
    if (!latestCompletedAt) return false;

    return latestCompletedAt <= getRetentionCutoff();
  }

  /**
   * Run one cleanup cycle.
   *
   * Phase 1: Delete eligible child records first (independent of parents).
   * Phase 2: For each eligible parent, verify all children are deleted or
   *          eligible, then delete children and parent within a transaction.
   *
   * Returns deletion statistics.
   */
  async cleanup(): Promise<{
    deletedChildren: number;
    deletedParents: number;
  }> {
    const olderThan = getRetentionCutoff();
    let deletedChildren = 0;
    let deletedParents = 0;

    // Phase 1: Delete eligible children first.
    const eligibleChildren =
      await notificationOutboxRepository.findEligibleForCleanup({
        olderThan,
        limit: this.batchSize,
        isChild: true,
      });

    if (eligibleChildren.length > 0) {
      deletedChildren =
        await notificationOutboxRepository.deleteByIds(
          eligibleChildren.map((event) => Number(event.id)),
        );

      logger.info(
        {
          deletedChildren,
          retentionDays: getRetentionDays(),
        },
        "Notification outbox child records cleaned up",
      );
    }

    // Phase 2: Delete eligible parents whose children are all gone.
    const eligibleParents =
      await notificationOutboxRepository.findEligibleForCleanup({
        olderThan,
        limit: this.batchSize,
        isChild: false,
      });

    for (const parent of eligibleParents) {
      const parentDeleted = await this.deleteParentIfChildrenCleared(
        Number(parent.id),
        olderThan,
      );

      if (parentDeleted) {
        deletedParents += 1;
      }
    }

    if (deletedParents > 0) {
      logger.info(
        {
          deletedParents,
          retentionDays: getRetentionDays(),
        },
        "Notification outbox parent records cleaned up",
      );
    }

    return { deletedChildren, deletedParents };
  }

  /**
   * Delete a parent outbox record only when all its children are deleted
   * or eligible for cleanup. Runs within a transaction for atomicity.
   */
  private async deleteParentIfChildrenCleared(
    parentId: number,
    olderThan: Date,
  ): Promise<boolean> {
    return sequelize.transaction(async (transaction: Transaction) => {
      // Re-fetch the parent with a row lock to verify it still exists and is eligible.
      const currentParent = await NotificationOutbox.findOne({
        where: { id: parentId },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });

      if (!currentParent) return false; // Already deleted by another cleanup run.
      if (!this.isEligibleForCleanup(currentParent)) return false;

      // Fetch children of this parent.
      const children =
        await notificationOutboxRepository.findChildrenByParent(
          parentId,
          transaction,
        );

      // If any child is retained (not eligible for cleanup), skip this parent.
      const retainedChildren = children.filter(
        (child) => !this.isEligibleForCleanup(child),
      );
      if (retainedChildren.length > 0) return false;

      // Delete all children first.
      if (children.length > 0) {
        await notificationOutboxRepository.deleteByIds(
          children.map((child) => Number(child.id)),
          transaction,
        );
      }

      // Then delete the parent.
      await notificationOutboxRepository.deleteByIds([parentId], transaction);

      return true;
    });
  }
}

export const notificationOutboxService = new NotificationOutboxService();
