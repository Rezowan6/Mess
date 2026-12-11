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
 * - All four completion timestamps must be NOT NULL and older than the retention
 *   cutoff. NULL completion timestamps make a record ineligible (safe default).
 * - Retention period starts from the latest stage completion timestamp,
 *   not from createdAt.
 * - Child records are deleted before their parent, within the same transaction.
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
   * Returns null if any stage has a NULL completion timestamp (safe default).
   */
  getLatestCompletionAt(event: NotificationOutbox): Date | null {
    const timestamps = [
      event.fanoutCompletedAt,
      event.persistenceCompletedAt,
      event.realtimeCompletedAt,
      event.pushCompletedAt,
    ];

    // If any completion timestamp is NULL, the record is ineligible for cleanup.
    // This is the safe default: we don't delete records with unknown completion.
    if (
      timestamps.some((t) => t === null || t === undefined)
    ) {
      return null;
    }

    const dates = timestamps as Date[];
    return new Date(Math.max(...dates.map((t) => t.getTime())));
  }

  /**
   * Check whether an outbox record is eligible for cleanup.
   * All stages must be terminal, all completion timestamps must be NOT NULL,
   * and the latest completion must be older than the retention cutoff.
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
   * Phase 1: Delete eligible child records first within a transaction.
   *   - Child selection uses FOR UPDATE + SKIP LOCKED row-level locking.
   *   - deleteByIds re-verifies eligibility before deleting.
   * Phase 2: For each eligible parent, verify all children are deleted or
   *   eligible, then delete children and parent within a transaction.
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

    // Phase 1: Delete eligible children first, all within one transaction.
    // Selection and deletion are atomic: rows are locked with FOR UPDATE + SKIP LOCKED,
    // and eligibility is re-verified inside deleteByIds before deletion.
    const childDeletion = await sequelize.transaction(
      async (transaction: Transaction) => {
        const eligibleChildren =
          await notificationOutboxRepository.findEligibleForCleanup({
            olderThan,
            limit: this.batchSize,
            isChild: true,
            transaction,
          });

        if (eligibleChildren.length === 0) return 0;

        return notificationOutboxRepository.deleteByIds(
          eligibleChildren.map((event) => Number(event.id)),
          olderThan,
          transaction,
        );
      },
    );

    deletedChildren = childDeletion;

    if (deletedChildren > 0) {
      logger.info(
        {
          deletedChildren,
          retentionDays: getRetentionDays(),
        },
        "Notification outbox child records cleaned up",
      );
    }

    // Phase 2: Delete eligible parents whose children are all gone.
    // Each parent is handled in its own transaction with child row locking.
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
   *
   * Safety:
   *   - Parent row is locked with FOR UPDATE.
   *   - All child rows are locked with FOR UPDATE (no SKIP LOCKED — a locked
   *     child means the parent cannot be safely deleted yet).
   *   - Each child's eligibility is verified before deletion.
   *   - If any child is retained (non-terminal or within retention period),
   *     the parent is NOT deleted.
   *   - Children and parent are deleted in the same transaction.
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

      // Fetch children of this parent with row locks.
      const children =
        await notificationOutboxRepository.findChildrenByParent(
          parentId,
          transaction,
        );

      // If any child is retained (not eligible for cleanup), skip this parent.
      // A retained child means the parent cannot be safely deleted yet.
      const retainedChildren = children.filter(
        (child) => !this.isEligibleForCleanup(child),
      );
      if (retainedChildren.length > 0) return false;

      // Delete all eligible children first, within the same transaction.
      if (children.length > 0) {
        const deletedChildrenCount =
          await notificationOutboxRepository.deleteByIds(
            children.map((child) => Number(child.id)),
            olderThan,
            transaction,
        );

        if (deletedChildrenCount !== children.length) {
          // Some children were not deleted (e.g. became ineligible due to
          // concurrent worker processing). Abort parent deletion to retain
          // parent–child consistency.
          return false;
        }
      }

      // Then delete the parent, re-verifying eligibility inside deleteByIds.
      const deletedParentCount =
        await notificationOutboxRepository.deleteByIds(
          [parentId],
          olderThan,
          transaction,
        );

      if (deletedParentCount !== 1) {
        // Parent was not deleted (e.g. deleted by another cleanup run).
        return false;
      }

      return true;
    });
  }
}

export const notificationOutboxService = new NotificationOutboxService();
