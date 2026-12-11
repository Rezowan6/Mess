export const toMoneyCents = (amount: number): number => {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Amount must be a finite non-negative number.");
  }

  return Math.round((amount + Number.EPSILON) * 100);
};

export const formatMoneyCents = (cents: number): string =>
  (cents / 100).toFixed(2);

/**
 * Splits the total amount in cents without floating-point drift.
 * Any remainder cent is assigned to the first members so the persisted
 * member rows always add up exactly to the party expense total.
 */
export const allocateMoneyCents = (
  amount: number,
  memberCount: number,
): number[] => {
  if (!Number.isInteger(memberCount) || memberCount < 1) {
    throw new Error("At least one member is required.");
  }

  const totalCents = toMoneyCents(amount);
  const baseCents = Math.floor(totalCents / memberCount);
  const remainderCents = totalCents % memberCount;

  return Array.from(
    { length: memberCount },
    (_, index) => baseCents + (index < remainderCents ? 1 : 0),
  );
};
