import { appTime } from "@/configs/time.js";

export const canAcquireSchedulerLease = ({
  lockedBy,
  leaseExpiresAt,
  owner,
  now,
}: {
  lockedBy: string | null;
  leaseExpiresAt: Date | null;
  owner: string;
  now: Date;
}): boolean =>
  !leaseExpiresAt || leaseExpiresAt <= now || lockedBy === owner;

export const getNextMealAutomationDate = (
  lastScheduledDate: string | null,
  currentDate: string,
): string | null => {
  if (!lastScheduledDate) return currentDate;
  if (lastScheduledDate >= currentDate) return null;

  return appTime(lastScheduledDate).add(1, "day").format("YYYY-MM-DD");
};

export const canApproveMealDate = (
  targetDate: string,
  currentDate: string,
): boolean => targetDate <= currentDate;
