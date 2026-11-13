import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";
import { env } from "./env.js";

dayjs.extend(utc);
dayjs.extend(timezone);

export const APP_TIMEZONE = env.APP_TIMEZONE || "Asia/Dhaka";

export const appTime = (date?: Date | string | number) => {
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return dayjs.tz(date, APP_TIMEZONE);
  }

  return dayjs(date).tz(APP_TIMEZONE);
};
