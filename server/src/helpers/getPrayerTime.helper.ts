import { getMaghribTimeForDate } from "@/jobs/mealRequest/mealRequest.time.js";

export const getMaghribTime = (date: Date): Date => {
  return getMaghribTimeForDate(date);
};
