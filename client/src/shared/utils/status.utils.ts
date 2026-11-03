// One place for every module: bills, rice, settlements...
const STATUS_BADGE_VARIANT = {
  pending: "soft-warning",
  partially_paid: "soft-info",
  paid: "soft-success",
  approved: "soft-success",
  rejected: "soft-error",
  awaiting_confirmation: "soft-info",
  completed: "soft-success",
  confirmed: "soft-success",
  disputed: "soft-error",
  cancelled: "soft-error",
  expired: "soft-warning",
} as const;

// Unknown status gets a neutral colour instead of crashing.
// toLowerCase also covers modules that store statuses in upper case (PAID, PENDING).
export const getStatusBadgeVariant = (status?: string | null) =>
  STATUS_BADGE_VARIANT[
    (status ?? "").toLowerCase() as keyof typeof STATUS_BADGE_VARIANT
  ] ?? "soft-secondary";

// "partially_paid" -> "Partially Paid"
export const formatStatusLabel = (status?: string | null): string =>
  (status ?? "")
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
