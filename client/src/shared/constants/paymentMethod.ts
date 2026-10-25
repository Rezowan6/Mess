export const PAYMENT_METHOD_VALUES = [
  "cash",
  "bkash",
  "nagad",
  "rocket",
  "bank",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHOD_VALUES)[number];

// Record: a new value above without a label here is a compile error
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
  bank: "Bank",
};

export interface PaymentMethodOption {
  label: string;
  value: PaymentMethod;
}

const toOptions = (values: readonly PaymentMethod[]): PaymentMethodOption[] =>
  values.map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }));

// Every form that pays money: rice, current bill, settlement, deposit
export const PAYMENT_METHOD_OPTIONS = toOptions(PAYMENT_METHOD_VALUES);

// Methods that have an account number. Cash has none.
// To drop bank from the saved accounts, remove it here, nowhere else.
export const PAYMENT_ACCOUNT_PROVIDER_VALUES = [
  "bkash",
  "nagad",
  "rocket",
  "bank",
] as const satisfies readonly PaymentMethod[];

export type PaymentAccountProvider =
  (typeof PAYMENT_ACCOUNT_PROVIDER_VALUES)[number];

export const PAYMENT_ACCOUNT_PROVIDER_OPTIONS = toOptions(
  PAYMENT_ACCOUNT_PROVIDER_VALUES,
);

export const isPaymentMethod = (value: unknown): value is PaymentMethod =>
  PAYMENT_METHOD_VALUES.includes(value as PaymentMethod);

const toKey = (value: string) => value.toLowerCase().replace(/\s+/g, "");

// Old records may hold free text like "Cash" or "bKash"
export const normalizePaymentMethod = (
  value?: string | null,
  fallback: PaymentMethod = "cash",
): PaymentMethod => {
  const key = toKey(value ?? "");

  return isPaymentMethod(key) ? key : fallback;
};

// For display: "bkash" -> "bKash". Unknown old text is shown as it is.
export const getPaymentMethodLabel = (value?: string | null): string => {
  if (!value) return "—";

  const key = toKey(value);

  return isPaymentMethod(key) ? PAYMENT_METHOD_LABELS[key] : value;
};
