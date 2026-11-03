import { toSafeRecord } from "./auditLog.redact";

type RawRecord = Record<string, unknown> | null | undefined;

export type ChangeKind = "added" | "removed" | "changed" | "unchanged";

export interface ChangeRow {
  key: string;
  before: unknown;
  after: unknown;
  kind: ChangeKind;
}

export interface ChangeSummary {
  rows: ChangeRow[];
  showBefore: boolean;
  showAfter: boolean;
  changedCount: number;
}

const isSameValue = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;

  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

export const buildChangeSummary = (
  oldValues: RawRecord,
  newValues: RawRecord,
): ChangeSummary => {
  const before = oldValues ?? null;
  const after = newValues ?? null;

  // The comparison uses the real values, so a hidden (redacted) field still shows as changed.
  // The screen only ever receives the redacted copies.
  const safeBefore = toSafeRecord(before);
  const safeAfter = toSafeRecord(after);

  const keys = [
    ...new Set([...Object.keys(after ?? {}), ...Object.keys(before ?? {})]),
  ];

  const rows = keys.map((key): ChangeRow => {
    const hadBefore = before !== null && key in before;
    const hasAfter = after !== null && key in after;

    const kind: ChangeKind = !hadBefore
      ? "added"
      : !hasAfter
        ? "removed"
        : isSameValue(before?.[key], after?.[key])
          ? "unchanged"
          : "changed";

    return {
      key,
      before: safeBefore?.[key],
      after: safeAfter?.[key],
      kind,
    };
  });

  return {
    rows,
    showBefore: Object.keys(before ?? {}).length > 0,
    showAfter: Object.keys(after ?? {}).length > 0,
    changedCount: rows.filter((row) => row.kind !== "unchanged").length,
  };
};
