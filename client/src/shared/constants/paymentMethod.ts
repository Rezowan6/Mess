/**
 * Shared payment-method values and labels.
 *
 * Keep the wire-format values unchanged per module:
 * - bills use lowercase values;
 * - settlements and rice payments use uppercase values.
 */

export const PAYMENT_METHOD = {
  CASH: "CASH",
  BKASH: "BKASH",
  NAGAD: "NAGAD",
  ROCKET: "ROCKET",
  BANK: "BANK",
  OTHER: "OTHER",
} as const;

export const PAYMENT_METHODS = [
  PAYMENT_METHOD.CASH,
  PAYMENT_METHOD.BKASH,
  PAYMENT_METHOD.NAGAD,
  PAYMENT_METHOD.ROCKET,
  PAYMENT_METHOD.BANK,
  PAYMENT_METHOD.OTHER,
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: PAYMENT_METHOD.CASH },
  { label: "bKash", value: PAYMENT_METHOD.BKASH },
  { label: "Nagad", value: PAYMENT_METHOD.NAGAD },
  { label: "Rocket", value: PAYMENT_METHOD.ROCKET },
  { label: "Bank", value: PAYMENT_METHOD.BANK },
  { label: "Other", value: PAYMENT_METHOD.OTHER },
] as const;

export const BILL_PAYMENT_METHODS = [
  "cash",
  "bkash",
  "nagad",
  "rocket",
  "bank",
] as const;

export type BillPaymentMethod = (typeof BILL_PAYMENT_METHODS)[number];

export const BILL_PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: "cash" },
  { label: "bKash", value: "bkash" },
  { label: "Nagad", value: "nagad" },
  { label: "Rocket", value: "rocket" },
  { label: "Bank", value: "bank" },
] as const;

export const RICE_PAYMENT_METHODS = [
  PAYMENT_METHOD.CASH,
  PAYMENT_METHOD.BKASH,
  PAYMENT_METHOD.BANK,
  PAYMENT_METHOD.OTHER,
] as const;

export type RicePaymentMethod = (typeof RICE_PAYMENT_METHODS)[number];

export const RICE_PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: PAYMENT_METHOD.CASH },
  { label: "bKash", value: PAYMENT_METHOD.BKASH },
  { label: "Bank", value: PAYMENT_METHOD.BANK },
  { label: "Other", value: PAYMENT_METHOD.OTHER },
] as const;

const normalizeKey = (value: string): string =>
  value.toLowerCase().replace(/[\s_-]+/g, "");

/** Normalizes display/API strings to one of the values allowed by the caller. */
export const normalizePaymentMethod = <T extends string>(
  value: string | null | undefined,
  allowedValues: readonly T[],
  fallback: T,
): T => {
  const normalizedValue = normalizeKey(value ?? "");
  return (
    allowedValues.find((method) => normalizeKey(method) === normalizedValue) ??
    fallback
  );
};

export const normalizeBillPaymentMethod = (
  value?: string | null,
): BillPaymentMethod =>
  normalizePaymentMethod(value, BILL_PAYMENT_METHODS, "cash");

export const getPaymentMethodLabel = (
  value: string | null | undefined,
): string => {
  if (!value?.trim()) return "—";

  const normalizedValue = normalizeKey(value);

  const option = [
    ...PAYMENT_METHOD_OPTIONS,
    ...BILL_PAYMENT_METHOD_OPTIONS,
  ].find((item) => normalizeKey(item.value) === normalizedValue);

  return option?.label ?? value;
};
