import { formatMonthName } from "@/shared/utils/date.utils";
import { formatCurrency } from "@/shared/utils/currency";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import type { SettlementTone } from "../configs/settlementDetails.tone";
import type { ISettlement } from "../types/settlement.types";

const userName = (name: string | undefined, id: number) =>
  name ?? `User #${id}`;

export const getSettlementPeriod = (settlement: ISettlement): string =>
  settlement.mealSession
    ? `${formatMonthName(settlement.mealSession.month)} ${settlement.mealSession.year}`
    : `Session #${settlement.mealSessionId}`;

export const getDirectionLabel = (settlement: ISettlement): string =>
  settlement.payerId === settlement.memberId ? "Member pays" : "Member is paid";

// ---------- What is happening now ----------

interface StatusNotice {
  tone: SettlementTone;
  title: string;
  description: string;
}

export const getStatusNotice = (settlement: ISettlement): StatusNotice => {
  const amount = formatCurrency(Number(settlement.amount), settlement.currency);
  const payer = userName(settlement.payer?.name, settlement.payerId);
  const payee = userName(settlement.payee?.name, settlement.payeeId);

  switch (settlement.status.toUpperCase()) {
    case "PENDING":
      return {
        tone: "warning",
        title: "Payment pending",
        description: `${payer} needs to pay ${amount} to ${payee}.`,
      };

    case "PAID":
    case "AWAITING_CONFIRMATION":
      return {
        tone: "info",
        title: "Waiting for confirmation",
        description: `${payer} marked ${amount} as paid. ${payee} needs to confirm that the money was received.`,
      };

    case "COMPLETED":
      return {
        tone: "success",
        title: "Settlement completed",
        description: `${payee} confirmed the payment of ${amount}. Nothing more needs to be done.`,
      };

    case "DISPUTED":
      return {
        tone: "danger",
        title: "Settlement disputed",
        description:
          settlement.disputeReason ??
          "A problem was reported with this settlement and it needs a review.",
      };

    case "CANCELLED":
      return {
        tone: "danger",
        title: "Settlement cancelled",
        description:
          settlement.cancelReason ?? "This settlement was cancelled.",
      };

    case "EXPIRED":
      return {
        tone: "warning",
        title: "Settlement expired",
        description: "This settlement was not completed in time.",
      };

    default:
      return {
        tone: "info",
        title: formatStatusLabel(settlement.status),
        description: `${payer} and ${payee} have a settlement of ${amount}.`,
      };
  }
};

// ---------- Activity ----------

export interface SettlementEvent {
  key: string;
  title: string;
  at: string;
  by?: string;
  note?: string | null;
  tone: SettlementTone;
}

// The API sends only user ids for these fields, the names come from the three people we already have
const createNameResolver = (settlement: ISettlement) => {
  const names = new Map<number, string>();

  for (const person of [
    settlement.member,
    settlement.payer,
    settlement.payee,
  ]) {
    if (person) names.set(person.id, person.name);
  }

  return (id?: number | null): string | undefined =>
    id === null || id === undefined
      ? undefined
      : (names.get(id) ?? `User #${id}`);
};

export const buildSettlementEvents = (
  settlement: ISettlement,
): SettlementEvent[] => {
  const nameOf = createNameResolver(settlement);
  const events: SettlementEvent[] = [];

  events.push({
    key: "created",
    title: "Settlement created",
    at: settlement.initiatedAt ?? settlement.createdAt,
    // No initiator means the system created it
    by: nameOf(settlement.initiatedBy) ?? "System",
    tone: "info",
  });

  if (settlement.paidAt) {
    events.push({
      key: "paid",
      title: "Marked as paid",
      at: settlement.paidAt,
      note: settlement.transactionReference
        ? `Reference: ${settlement.transactionReference}`
        : null,
      tone: "warning",
    });
  }

  if (settlement.disputedAt) {
    events.push({
      key: "disputed",
      title: "Disputed",
      at: settlement.disputedAt,
      by: nameOf(settlement.disputedBy),
      note: settlement.disputeReason,
      tone: "danger",
    });
  }

  if (settlement.cancelledAt) {
    events.push({
      key: "cancelled",
      title: "Cancelled",
      at: settlement.cancelledAt,
      by: nameOf(settlement.cancelledBy),
      note: settlement.cancelReason,
      tone: "danger",
    });
  }

  if (settlement.resolvedAt) {
    events.push({
      key: "resolved",
      title:
        settlement.status.toUpperCase() === "COMPLETED"
          ? "Completed"
          : "Resolved",
      at: settlement.resolvedAt,
      by: nameOf(settlement.resolvedBy),
      note: settlement.resolutionNote,
      tone: "success",
    });
  }

  return events.sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
};

// ---------- Balance ----------

export const formatSignedAmount = (value: number, currency: string): string =>
  `${value < 0 ? "−" : ""}${formatCurrency(Math.abs(value), currency)}`;

export const getBalanceLabel = (value: number): string => {
  if (value < 0) return "Payable";
  if (value > 0) return "Receivable";

  return "Settled";
};
