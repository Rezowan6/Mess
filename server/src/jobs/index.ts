import { startCurrentBillBulkWorker } from "./currentBill/currentBillBulk.worker.js";
import { startCurrentBillBulkNotificationWorker } from "./currentBill/currentBillBulkNotification.worker.js";
import { deleteExpiredCurrentBillsJob } from "./currentBill/deleteExpiredCurrentBills.job.js";
import { deleteExpiredKhalaBillsJob } from "./khalaBill/deleteExpiredKhalaBills.job.js";
import { startMealRequestJob } from "./mealRequest/mealRequest.job.js";
import { startMealRequestApprovalWorker } from "./mealRequest/mealRequestApproval.worker.js";
import { startMealRequestGenerationWorker } from "./mealRequest/mealRequestGeneration.worker.js";
import { deleteExpiredPushSubscriptionsJob } from "./pushSubscription/deleteExpiredPushSubscriptions.job.js";

export const startAllJobs = (): void => {
  startMealRequestJob();
  startMealRequestApprovalWorker();
  startMealRequestGenerationWorker();
  deleteExpiredCurrentBillsJob();
  deleteExpiredKhalaBillsJob();
  deleteExpiredPushSubscriptionsJob();
  // startCurrentBillBulkWorker();
  // startCurrentBillBulkNotificationWorker();
};
