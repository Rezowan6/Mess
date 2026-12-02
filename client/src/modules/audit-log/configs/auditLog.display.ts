import type { IBadgeVariant } from "@/shared/components/ui/Badge";
import type { ToneName } from "@/shared/constants/tone.constants";

// ---------- Action ----------

const ACTION_VERB_VARIANT: Record<string, IBadgeVariant> = {
  CREATED: "soft-success",
  ADDED: "soft-success",
  COMPLETED: "soft-success",
  CONFIRMED: "soft-success",
  PAID: "soft-success",
  UPDATED: "soft-info",
  CHANGED: "soft-info",
  RESTORED: "soft-secondary",
  DISPUTED: "soft-warning",
  ESCALATED: "soft-warning",
  EXPIRED: "soft-warning",
  DELETED: "soft-error",
  REMOVED: "soft-error",
  CANCELLED: "soft-error",
  REJECTED: "soft-error",
};

// "SETTLEMENT_CREATED" -> "CREATED"
export const getAuditActionVerb = (action: string): string =>
  action.split("_").pop() ?? action;

export const getAuditActionVariant = (action: string): IBadgeVariant =>
  ACTION_VERB_VARIANT[getAuditActionVerb(action).toUpperCase()] ??
  "soft-secondary";

// ---------- Field names ----------

// "mealSessionId" -> "Meal Session ID"
export const formatFieldLabel = (key: string): string =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) =>
      word.toLowerCase() === "id"
        ? "ID"
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");

// ---------- Field values ----------

export type FieldKind =
  "money" | "status" | "paymentMethod" | "dateTime" | "date" | "id" | "text";

const MONEY_KEY = /(amount|balance|price|cost)$/i;
const STATUS_KEY = /status$/i;
const ID_KEY = /id$/i;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_KEYS = new Set(["paymentmethod", "provider", "method"]);

export const getFieldKind = (key: string, value: unknown): FieldKind => {
  if (typeof value === "string") {
    if (ISO_DATE_TIME.test(value)) return "dateTime";
    if (ISO_DATE.test(value)) return "date";
  }

  const normalizedKey = key.replace(/[_\s-]/g, "").toLowerCase();

  if (PAYMENT_KEYS.has(normalizedKey)) return "paymentMethod";

  if (STATUS_KEY.test(key)) return "status";

  const isNumeric =
    typeof value === "number" ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      !Number.isNaN(Number(value)));

  if (MONEY_KEY.test(key) && isNumeric) return "money";

  if (ID_KEY.test(key) && typeof value === "number") return "id";

  return "text";
};

// ---------- IP address ----------

const LOCAL_ADDRESSES = new Set(["::1", "127.0.0.1", "::ffff:127.0.0.1"]);

export const formatIpAddress = (ip: string): string =>
  LOCAL_ADDRESSES.has(ip) ? `${ip} (localhost)` : ip;

const ACTION_VERB_TONE: Record<string, ToneName> = {
  CREATED: "success",
  ADDED: "success",
  COMPLETED: "success",
  CONFIRMED: "success",
  APPROVED: "success",
  PAID: "success",
  UPDATED: "info",
  CHANGED: "info",
  RESTORED: "info",
  DISPUTED: "warning",
  ESCALATED: "warning",
  EXPIRED: "warning",
  DELETED: "danger",
  REMOVED: "danger",
  CANCELLED: "danger",
  REJECTED: "danger",
};

// Does the last word of the action ("CREATED" in "SETTLEMENT_CREATED") say what was done?
export const hasKnownAuditVerb = (action: string): boolean =>
  getAuditActionVerb(action).toUpperCase() in ACTION_VERB_TONE;

export const getAuditActionTone = (action: string): ToneName =>
  ACTION_VERB_TONE[getAuditActionVerb(action).toUpperCase()] ?? "info";
