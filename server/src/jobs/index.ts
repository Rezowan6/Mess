import {
  deleteExpiredCurrentBillsJob,
  stopDeleteExpiredCurrentBillsJob,
} from "./currentBill/deleteExpiredCurrentBills.job.js";
import {
  deleteExpiredKhalaBillsJob,
  stopDeleteExpiredKhalaBillsJob,
} from "./khalaBill/deleteExpiredKhalaBills.job.js";
import {
  startMealRequestApprovalWorker,
  stopMealRequestApprovalWorker,
} from "./mealRequest/mealRequestApproval.worker.js";
import {
  startMealRequestGenerationWorker,
  stopMealRequestGenerationWorker,
} from "./mealRequest/mealRequestGeneration.worker.js";
import {
  deleteExpiredPushSubscriptionsJob,
  stopDeleteExpiredPushSubscriptionsJob,
} from "./pushSubscription/deleteExpiredPushSubscriptions.job.js";
import {
  deleteExpiredNotificationOutboxJob,
  stopDeleteExpiredNotificationOutboxJob,
} from "./notification/deleteExpiredNotificationOutbox.job.js";
import {
  startMealRequestJob,
  stopMealRequestJob,
} from "./mealRequest/mealRequest.job.js";
import {
  startMealNotificationPersistenceWorker,
  startMealNotificationPushWorker,
  stopMealNotificationPersistenceWorker,
  stopMealNotificationPushWorker,
} from "./mealRequest/mealNotificationOutbox.worker.js";
import {
  deleteUnverifiedUsersJob,
  stopDeleteUnverifiedUsersJob,
} from "./users/deleteUnverifiedUsers.job.js";
import {
  deleteExpiredRefreshTokensJob,
  stopDeleteExpiredRefreshTokensJob,
} from "./refreshToken/deleteExpiredRefreshTokens.job.js";
import {
  startCurrentBillBulkWorker,
  stopCurrentBillBulkWorker,
} from "./currentBill/currentBillBulk.worker.js";
import {
  startCurrentBillBulkNotificationWorker,
  stopCurrentBillBulkNotificationWorker,
} from "./currentBill/currentBillBulkNotification.worker.js";
import {
  expireSubscriptionsJob,
  stopExpireSubscriptionsJob,
} from "./subscription/expireSubscriptions.job.js";
import { env } from "@/configs/env.js";
import {
  startNotificationOutboxFanoutWorker,
  startNotificationOutboxPersistenceWorker,
  startNotificationOutboxRealtimeWorker,
  startNotificationOutboxPushWorker,
  stopNotificationOutboxWorkers,
} from "./notification/notificationOutbox.worker.js";
import { closeNotificationPushRateLimiter } from "../modules/notification/notificationPushRateLimiter.js";
import { workerRegistry } from "@/modules/systemMonitoring/workers/systemMonitoringWorkerRegistry.service.js";
import {
  startBillingReconciliationWorker,
  stopBillingReconciliationWorker,
} from "./billing/billingReconciliation.worker.js";

export const startNotificationOutboxMemberWorkers = (): void => {
  startNotificationOutboxFanoutWorker();
  startNotificationOutboxPersistenceWorker();
};

export const startAllJobs = (): void => {
  startMealRequestJob();
  workerRegistry.noteStarted("meal-request-scheduler", "scheduler");
  startMealRequestApprovalWorker();
  workerRegistry.noteStarted("meal-request-approval", "batch");
  startMealRequestGenerationWorker();
  workerRegistry.noteStarted("meal-request-generation", "batch");
  startMealNotificationPersistenceWorker();
  workerRegistry.noteStarted("meal-notification-persistence", "outbox");
  startMealNotificationPushWorker();
  workerRegistry.noteStarted("meal-notification-push", "outbox");
  startNotificationOutboxMemberWorkers();
  workerRegistry.noteStarted("notification-outbox-fanout", "outbox");
  workerRegistry.noteStarted("notification-outbox-persistence", "outbox");
  if (env.PROCESS_ROLE === "all") {
    startNotificationOutboxRealtimeWorker();
    workerRegistry.noteStarted("notification-outbox-realtime", "outbox");
  }
  startNotificationOutboxPushWorker();
  workerRegistry.noteStarted("notification-outbox-push", "outbox");
  deleteUnverifiedUsersJob();
  workerRegistry.noteStarted("cleanup-unverified-users", "cleanup");
  deleteExpiredRefreshTokensJob();
  workerRegistry.noteStarted("cleanup-refresh-tokens", "cleanup");
  deleteExpiredCurrentBillsJob();
  workerRegistry.noteStarted("cleanup-current-bills", "cleanup");
  deleteExpiredKhalaBillsJob();
  workerRegistry.noteStarted("cleanup-khala-bills", "cleanup");
  deleteExpiredPushSubscriptionsJob();
  workerRegistry.noteStarted("cleanup-push-subscriptions", "cleanup");
  deleteExpiredNotificationOutboxJob();
  workerRegistry.noteStarted("cleanup-notification-outbox", "cleanup");
  startCurrentBillBulkWorker();
  workerRegistry.noteStarted("current-bill-bulk", "batch");
  startCurrentBillBulkNotificationWorker();
  workerRegistry.noteStarted("current-bill-bulk-notification", "outbox");
  expireSubscriptionsJob();
  workerRegistry.noteStarted("expire-subscriptions", "cleanup");

  startBillingReconciliationWorker();
  workerRegistry.noteStarted("billing-reconciliation", "reconciliation");

  startMealRequestApprovalWorker();
  startMealRequestGenerationWorker();
  startMealNotificationPersistenceWorker();
  startMealNotificationPushWorker();
  startNotificationOutboxMemberWorkers();
  if (env.PROCESS_ROLE === "all") {
    startNotificationOutboxRealtimeWorker();
  }
  startNotificationOutboxPushWorker();

  deleteUnverifiedUsersJob();
  deleteExpiredRefreshTokensJob();
  deleteExpiredCurrentBillsJob();
  deleteExpiredKhalaBillsJob();

  deleteExpiredPushSubscriptionsJob();

  deleteExpiredNotificationOutboxJob();

  startCurrentBillBulkWorker();
  startCurrentBillBulkNotificationWorker();

  expireSubscriptionsJob();
};

export const stopAllJobs = async (): Promise<void> => {
  await Promise.all([
    stopMealRequestJob(),
    stopMealRequestApprovalWorker(),
    stopMealRequestGenerationWorker(),
    stopMealNotificationPersistenceWorker(),
    stopMealNotificationPushWorker(),
    stopNotificationOutboxWorkers(),
    stopDeleteUnverifiedUsersJob(),
    stopDeleteExpiredRefreshTokensJob(),
    stopDeleteExpiredCurrentBillsJob(),
    stopDeleteExpiredKhalaBillsJob(),
    stopDeleteExpiredPushSubscriptionsJob(),
    stopDeleteExpiredNotificationOutboxJob(),
    stopCurrentBillBulkNotificationWorker(),
    stopCurrentBillBulkWorker(),

    stopExpireSubscriptionsJob(),
    stopBillingReconciliationWorker(),
  ]);
  await closeNotificationPushRateLimiter();
  await workerRegistry.markAllStopped();
};
