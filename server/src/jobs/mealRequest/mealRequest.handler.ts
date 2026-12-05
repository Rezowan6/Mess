import { mealPreferenceService } from "@/modules/MealPreference/mealPreference.service.js";
import { formatDisplayDate } from "@/utils/date.util.js";
import { logger } from "@/utils/logger.js";

export const runMealRequestGeneration = async (targetDate: string) => {
  const result = await mealPreferenceService.createAutoMealReq(targetDate);

  logger.info(
    {
      targetDate: formatDisplayDate(result.date),
      jobsAffectedCount: result.jobsAffectedCount,
    },
    "Daily meal automation work enqueued",
  );

  return result;
};
