export const REDACTED = "[REDACTED]";

// Long fragments are matched inside the whole key (camelCase and snake_case are the same here)
const SENSITIVE_FRAGMENTS = [
  "password",
  "passphrase",
  "token",
  "secret",
  "credential",
  "authorization",
  "cookie",
  "encrypted",
  "privatekey",
  "apikey",
  "accesskey",
  "cardnumber",
  "accountnumber",
  "accountno",
];

// Short words must match as a whole word, otherwise "shipping" or "mapping" would be hidden
const SENSITIVE_WORDS = new Set(["pin", "cvv", "otp"]);

export const isSensitiveKey = (key: string): boolean => {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

  const compact = spaced.replace(/[_\-\s]/g, "");

  if (SENSITIVE_FRAGMENTS.some((fragment) => compact.includes(fragment))) {
    return true;
  }

  return spaced.split(/[_\-\s]+/).some((word) => SENSITIVE_WORDS.has(word));
};

export const redactSensitiveValues = (
  value: unknown,
  seen = new WeakSet<object>(),
): unknown => {
  if (value === null || value === undefined) return value;

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) return "[Circular]";

    seen.add(value);
    const result = value.map((item) => redactSensitiveValues(item, seen));
    seen.delete(value);

    return result;
  }

  if (typeof value === "object") {
    if (seen.has(value)) return "[Circular]";

    seen.add(value);

    const result = Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([key, nestedValue]) => [
          key,
          isSensitiveKey(key)
            ? REDACTED
            : redactSensitiveValues(nestedValue, seen),
        ],
      ),
    );

    seen.delete(value);
    return result;
  }

  return String(value);
};

type RawRecord = Record<string, unknown> | null | undefined;

// Redaction happens once, here. Only the safe copy ever reaches the screen.
export const toSafeRecord = (
  value: RawRecord,
): Record<string, unknown> | null => {
  if (!value || Object.keys(value).length === 0) return null;

  return redactSensitiveValues(value) as Record<string, unknown>;
};

export const toSafeJson = (value: RawRecord): string =>
  JSON.stringify(toSafeRecord(value) ?? {}, null, 2);
