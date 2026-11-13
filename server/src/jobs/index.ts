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
  startMealRequestJob,
  stopMealRequestJob,
} from "./mealRequest/mealRequest.job.js";
import {
  startMealRequestAutomationNotificationWorker,
  stopMealRequestAutomationNotificationWorker,
} from "./mealRequest/mealRequestAutomationNotification.worker.js";
import {
  deleteUnverifiedUsersJob,
  stopDeleteUnverifiedUsersJob,
} from "./users/deleteUnverifiedUsers.job.js";

export const startAllJobs = (): void => {
  startMealRequestJob();

  startMealRequestApprovalWorker();
  startMealRequestGenerationWorker();
  startMealRequestAutomationNotificationWorker();

  deleteUnverifiedUsersJob();
  deleteExpiredCurrentBillsJob();
  deleteExpiredKhalaBillsJob();

  deleteExpiredPushSubscriptionsJob();
  // startCurrentBillBulkWorker();
  // startCurrentBillBulkNotificationWorker();
};

export const stopAllJobs = async (): Promise<void> => {
  await Promise.all([
    stopMealRequestJob(),
    stopMealRequestApprovalWorker(),
    stopMealRequestGenerationWorker(),
    stopMealRequestAutomationNotificationWorker(),
    stopDeleteUnverifiedUsersJob(),
    stopDeleteExpiredCurrentBillsJob(),
    stopDeleteExpiredKhalaBillsJob(),
    stopDeleteExpiredPushSubscriptionsJob(),
  ]);
};
