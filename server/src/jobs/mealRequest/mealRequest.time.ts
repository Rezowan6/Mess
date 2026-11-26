import { env } from "@/configs/env.js";
import { APP_TIMEZONE, appTime } from "@/configs/time.js";
import { logger } from "@/utils/logger.js";
import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";

export const MAGHRIB_DELAY_MINUTES = 5;

const getCalculationParameters = () => {
  switch (env.MAGHRIB_CALCULATION_METHOD) {
    case "Egyptian":
      return CalculationMethod.Egyptian();
    case "Karachi":
      return CalculationMethod.Karachi();
    case "UmmAlQura":
      return CalculationMethod.UmmAlQura();
    case "Dubai":
      return CalculationMethod.Dubai();
    case "MoonsightingCommittee":
      return CalculationMethod.MoonsightingCommittee();
    case "NorthAmerica":
      return CalculationMethod.NorthAmerica();
    case "Kuwait":
      return CalculationMethod.Kuwait();
    case "Qatar":
      return CalculationMethod.Qatar();
    case "Singapore":
      return CalculationMethod.Singapore();
    case "Turkey":
      return CalculationMethod.Turkey();
    case "MuslimWorldLeague":
      return CalculationMethod.MuslimWorldLeague();
  }
};

export const getMaghribTimeForDate = (date: Date | string): Date => {
  const appDate = appTime(date);
  const prayerDate = new Date(
    appDate.year(),
    appDate.month(),
    appDate.date(),
    12,
  );
  const coordinates = new Coordinates(
    env.APP_LOCATION_LATITUDE,
    env.APP_LOCATION_LONGITUDE,
  );
  const prayerTimes = new PrayerTimes(
    coordinates,
    prayerDate,
    getCalculationParameters(),
  );

  return prayerTimes.maghrib;
};

// The calculation alone, with no logging. The due check runs every 10 seconds.
const calculateMealAutomationRunAt = (date: Date | string): Date =>
  appTime(getMaghribTimeForDate(date))
    .add(MAGHRIB_DELAY_MINUTES, "minute")
    .toDate();

export const getMealAutomationRunAt = (date: Date | string): Date => {
  const maghribTime = getMaghribTimeForDate(date);
  const runAt = appTime(maghribTime)
    .add(MAGHRIB_DELAY_MINUTES, "minute")
    .toDate();

  logger.debug(
    {
      date: appTime(date).format("YYYY-MM-DD"),
      maghribTime: appTime(maghribTime).format("YYYY-MM-DD HH:mm:ss"),
      delayMinutes: MAGHRIB_DELAY_MINUTES,
      runAt: appTime(runAt).format("YYYY-MM-DD HH:mm:ss"),
      timezone: APP_TIMEZONE,
    },
    "Meal automation exact run time calculated",
  );

  return runAt;
};

export const isMealAutomationDue = (
  now: Date | string,
  date: Date | string,
): boolean =>
  !appTime(now).isBefore(appTime(calculateMealAutomationRunAt(date)));

export const getMealAutomationRunAtForTargetDate = (
  targetDate: Date | string,
): Date => {
  const automationDate = appTime(targetDate)
    .subtract(1, "day")
    .format("YYYY-MM-DD");

  return getMealAutomationRunAt(automationDate);
};

export const getTodayMaghribTime = (): Date => {
  return getMaghribTimeForDate(appTime().format("YYYY-MM-DD"));
};

export const getNextMaghribTime = (): Date => {
  const now = appTime();
  const todayRunAt = appTime(getMealAutomationRunAt(now.format("YYYY-MM-DD")));

  if (todayRunAt.isAfter(now)) return todayRunAt.toDate();

  return getMealAutomationRunAt(now.add(1, "day").format("YYYY-MM-DD"));
};

export const logMealAutomationSchedule = (runAt: Date): void => {
  const runTime = appTime(runAt);

  logger.info(
    {
      runAt: runTime.format("YYYY-MM-DD HH:mm:ss"),
      runAtTime: runTime.format("hh:mm A"),
      timezone: APP_TIMEZONE,
      delayMinutes: MAGHRIB_DELAY_MINUTES,
      location: {
        latitude: env.APP_LOCATION_LATITUDE,
        longitude: env.APP_LOCATION_LONGITUDE,
      },
      calculationMethod: env.MAGHRIB_CALCULATION_METHOD,
    },
    "Meal automation exact next run time",
  );
};
