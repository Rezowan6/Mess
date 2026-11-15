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
  runMealRequestTestAfterOneMinute,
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
import { startCurrentBillBulkWorker } from "./currentBill/currentBillBulk.worker.js";
import { startCurrentBillBulkNotificationWorker } from "./currentBill/currentBillBulkNotification.worker.js";

export const startAllJobs = (): void => {
  startMealRequestJob();

  runMealRequestTestAfterOneMinute();

  startMealRequestApprovalWorker();
  startMealRequestGenerationWorker();
  startMealNotificationPersistenceWorker();
  startMealNotificationPushWorker();

  deleteUnverifiedUsersJob();
  deleteExpiredCurrentBillsJob();
  deleteExpiredKhalaBillsJob();

  deleteExpiredPushSubscriptionsJob();

  startCurrentBillBulkWorker();
  startCurrentBillBulkNotificationWorker();
};

export const stopAllJobs = async (): Promise<void> => {
  await Promise.all([
    stopMealRequestJob(),
    stopMealRequestApprovalWorker(),
    stopMealRequestGenerationWorker(),
    stopMealNotificationPersistenceWorker(),
    stopMealNotificationPushWorker(),
    stopDeleteUnverifiedUsersJob(),
    stopDeleteExpiredCurrentBillsJob(),
    stopDeleteExpiredKhalaBillsJob(),
    stopDeleteExpiredPushSubscriptionsJob(),
  ]);
};
