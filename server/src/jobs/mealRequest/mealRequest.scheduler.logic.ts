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

export const canApproveMealDate = (
  targetDate: string,
  currentDate: string,
): boolean => targetDate <= currentDate;
