import sequelize from "@/configs/db.js";
import { ApiError } from "@/utils/ApiError.js";
import type { Transaction } from "sequelize";
import {
  classifyConcurrencyError,
  describeConcurrencyError,
  withConcurrencyRetry,
} from "./settlement.concurrency.js";

/**
 * Lock order for every settlement transaction. Keep it, or deadlocks appear:
 *   1. meal session row   (only when creating a settlement or an attempt)
 *   2. settlement row     (SELECT ... FOR UPDATE)
 *   3. confirmation rows  (inserted, never locked first)
 * Never take a settlement lock and then ask for the meal session lock.
 *
 * Everything inside the callback must be database work only. Notifications
 * and sockets run after the commit, because a deadlock retry runs the whole
 * callback again.
 */
export const runSettlementTransaction = async <T>(
  callback: (transaction: Transaction) => Promise<T>,
): Promise<T> => {
  try {
    return await withConcurrencyRetry(() => sequelize.transaction(callback));
  } catch (error) {
    // Duplicate-key errors are left to the callers, which already give
    // their own specific 409 message.
    const kind = classifyConcurrencyError(error);
    if (kind === "DEADLOCK" || kind === "LOCK_TIMEOUT") {
      const described = describeConcurrencyError(error);
      if (described) throw new ApiError(described.status, described.message);
    }
    throw error;
  }
};
