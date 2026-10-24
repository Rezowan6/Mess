import { deleteExpiredCurrentBillsJob } from "./currentBill/deleteExpiredCurrentBills.job.js";
import { deleteExpiredKhalaBillsJob } from "./khalaBill/deleteExpiredKhalaBills.job.js";
import { startMealRequestJob } from "./mealRequest/mealRequest.job.js";

export const startAllJobs = (): void => {
  startMealRequestJob();
  deleteExpiredCurrentBillsJob();
  deleteExpiredKhalaBillsJob();
};
