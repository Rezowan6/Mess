import {
  SETTLEMENT_RESOLUTION_OUTCOME,
  type SettlementResolutionOutcome,
  type SettlementStatus,
} from "./settlement.interface.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";

/**
 * Single source of truth for settlement state transitions and for who may
 * perform them. Pure functions only: no database, no HTTP, no logging.
 * Changing a business rule should only require changing this file.
 */

const ROLE_ADMIN: MemberShipRole = "admin";
const ROLE_MANAGER: MemberShipRole = "manager";

export const SETTLEMENT_ACTION = [
  "UPDATE",
  "CANCEL",
  "MARK_PAID",
  "CONFIRM_RECEIVED",
  "ADMIN_APPROVE",
  "REJECT",
  "DISPUTE",
  "RESOLVE_DISPUTE",
] as const;

export type SettlementAction = (typeof SETTLEMENT_ACTION)[number];

export type SettlementPolicyDenyCode =
  | "INVALID_TRANSITION"
  | "OUTCOME_REQUIRED"
  | "OUTCOME_NOT_ALLOWED"
  | "NEW_ATTEMPT_NOT_ALLOWED"
  | "ROLE_NOT_ALLOWED"
  | "NOT_A_PARTY"
  | "ADMIN_REQUIRED"
  | "SELF_CONFIRMATION_NOT_ALLOWED";

export interface IPolicyDenied {
  allowed: false;
  code: SettlementPolicyDenyCode;
  message: string;
}

export interface IActorAllowed {
  allowed: true;
}

export interface ITransitionAllowed {
  allowed: true;
  next: SettlementStatus;
}

const denied = (
  code: SettlementPolicyDenyCode,
  message: string,
): IPolicyDenied => ({ allowed: false, code, message });

const ALLOWED: IActorAllowed = { allowed: true };

// State problems are conflicts (409), everything else is authorization (403)
const STATE_DENY_CODES: readonly SettlementPolicyDenyCode[] = [
  "INVALID_TRANSITION",
  "OUTCOME_REQUIRED",
  "OUTCOME_NOT_ALLOWED",
  "NEW_ATTEMPT_NOT_ALLOWED",
];

export const getPolicyDenialStatus = (
  code: SettlementPolicyDenyCode,
): 403 | 409 => (STATE_DENY_CODES.includes(code) ? 409 : 403);

// ---------- Status rules ----------

// PAID is a legacy status. New code never sets it, but old rows may still
// have it, so it can only be disputed (same as the current services).
export const TERMINAL_SETTLEMENT_STATUSES: readonly SettlementStatus[] = [
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
];

export const isSettlementTerminal = (status: SettlementStatus): boolean =>
  TERMINAL_SETTLEMENT_STATUSES.includes(status);

interface ITransitionRule {
  readonly from: readonly SettlementStatus[];
  // null means the resolution outcome decides the next status
  readonly to: SettlementStatus | null;
}

export const SETTLEMENT_TRANSITIONS: Readonly<
  Record<SettlementAction, ITransitionRule>
> = {
  UPDATE: { from: ["PENDING"], to: "PENDING" },
  CANCEL: { from: ["PENDING"], to: "CANCELLED" },
  MARK_PAID: { from: ["PENDING"], to: "AWAITING_CONFIRMATION" },
  CONFIRM_RECEIVED: { from: ["AWAITING_CONFIRMATION"], to: "COMPLETED" },
  ADMIN_APPROVE: { from: ["AWAITING_CONFIRMATION"], to: "COMPLETED" },
  REJECT: { from: ["AWAITING_CONFIRMATION"], to: "DISPUTED" },
  DISPUTE: {
    from: ["PENDING", "PAID", "AWAITING_CONFIRMATION"],
    to: "DISPUTED",
  },
  RESOLVE_DISPUTE: { from: ["DISPUTED"], to: null },
};

// ---------- Dispute resolution outcomes ----------

interface IResolutionOutcomeRule {
  readonly next: "COMPLETED" | "CANCELLED";
  readonly referenceRequired: boolean;
}

export const RESOLUTION_OUTCOME_RULES: Readonly<
  Record<SettlementResolutionOutcome, IResolutionOutcomeRule>
> = {
  VERIFIED_COMPLETED: { next: "COMPLETED", referenceRequired: true },
  CANCELLED_NO_PAYMENT: { next: "CANCELLED", referenceRequired: false },
  REFUNDED_OR_REVERSED: { next: "CANCELLED", referenceRequired: true },
};

export const isResolutionReferenceRequired = (
  outcome: SettlementResolutionOutcome,
): boolean => RESOLUTION_OUTCOME_RULES[outcome].referenceRequired;

const isKnownOutcome = (value: string): value is SettlementResolutionOutcome =>
  (SETTLEMENT_RESOLUTION_OUTCOME as readonly string[]).includes(value);

export const checkTransition = (
  action: SettlementAction,
  status: SettlementStatus,
  outcome?: SettlementResolutionOutcome,
): IPolicyDenied | ITransitionAllowed => {
  const rule = SETTLEMENT_TRANSITIONS[action];

  if (!rule.from.includes(status)) {
    return denied(
      "INVALID_TRANSITION",
      `Action ${action} is not allowed while the settlement is ${status}.`,
    );
  }

  if (action !== "RESOLVE_DISPUTE") {
    if (outcome !== undefined) {
      return denied(
        "OUTCOME_NOT_ALLOWED",
        `Action ${action} does not accept a resolution outcome.`,
      );
    }
    return { allowed: true, next: rule.to ?? status };
  }

  if (outcome === undefined) {
    return denied(
      "OUTCOME_REQUIRED",
      "A resolution outcome is required to resolve a dispute.",
    );
  }
  if (!isKnownOutcome(outcome)) {
    return denied("OUTCOME_NOT_ALLOWED", "Unknown resolution outcome.");
  }

  return { allowed: true, next: RESOLUTION_OUTCOME_RULES[outcome].next };
};

// ---------- Actor rules ----------

export interface ISettlementPolicyContext {
  actorId: number;
  actorRole: MemberShipRole;
  payerId: number;
  payeeId: number;
  // Tenant role of the payer. The payer's role decides who has authority.
  payerRole: MemberShipRole;
}

const isManagerOrAdmin = (role: MemberShipRole): boolean =>
  role === ROLE_ADMIN || role === ROLE_MANAGER;

/**
 * Confirmation authority by payer role:
 * - payer is a member or an admin: the manager (the payee) confirms
 * - payer is a manager: an admin confirms, and also resolves a dispute
 * Nobody confirms their own payment.
 */
export const requiresAdminConfirmation = (payerRole: MemberShipRole): boolean =>
  payerRole === ROLE_MANAGER;

export const checkActor = (
  action: SettlementAction,
  context: ISettlementPolicyContext,
): IPolicyDenied | IActorAllowed => {
  const { actorId, actorRole, payerId, payeeId, payerRole } = context;
  const isPayer = actorId === payerId;
  const isPayee = actorId === payeeId;

  switch (action) {
    case "UPDATE":
    case "CANCEL":
      return isManagerOrAdmin(actorRole)
        ? ALLOWED
        : denied(
            "ROLE_NOT_ALLOWED",
            "Only tenant managers can manage settlements.",
          );

    case "MARK_PAID":
      return isPayer
        ? ALLOWED
        : denied(
            "NOT_A_PARTY",
            "Only the settlement payer can mark the payment as paid.",
          );

    case "CONFIRM_RECEIVED":
      if (isPayer) {
        return denied(
          "SELF_CONFIRMATION_NOT_ALLOWED",
          "The payer cannot confirm receipt of their own payment.",
        );
      }
      if (!isPayee) {
        return denied(
          "NOT_A_PARTY",
          "Only the settlement payee can confirm receipt.",
        );
      }
      // A manager can never confirm a payment made by a manager. A member
      // payee (a manager paying out a member's balance) keeps confirming.
      if (requiresAdminConfirmation(payerRole) && actorRole === ROLE_MANAGER) {
        return denied(
          "ADMIN_REQUIRED",
          "An admin must confirm a payment made by a manager.",
        );
      }
      return ALLOWED;

    case "ADMIN_APPROVE":
      if (actorRole !== ROLE_ADMIN) {
        return denied(
          "ADMIN_REQUIRED",
          "Only an admin can approve this payment.",
        );
      }
      if (!requiresAdminConfirmation(payerRole)) {
        return denied(
          "ROLE_NOT_ALLOWED",
          "Admin approval applies only to a payment made by a manager.",
        );
      }
      if (isPayer) {
        return denied(
          "SELF_CONFIRMATION_NOT_ALLOWED",
          "The payer cannot approve their own payment.",
        );
      }
      if (!isPayee) {
        return denied(
          "NOT_A_PARTY",
          "Only the settlement payee can approve this payment.",
        );
      }
      return ALLOWED;

    case "REJECT":
      return isPayee
        ? ALLOWED
        : denied(
            "NOT_A_PARTY",
            "Only the settlement payee can reject a payment.",
          );

    case "DISPUTE":
      return isPayer || isPayee
        ? ALLOWED
        : denied("NOT_A_PARTY", "Only a settlement party can raise a dispute.");

    case "RESOLVE_DISPUTE":
      if (!isManagerOrAdmin(actorRole)) {
        return denied(
          "ROLE_NOT_ALLOWED",
          "Only tenant managers can resolve disputes.",
        );
      }
      if (requiresAdminConfirmation(payerRole) && actorRole !== ROLE_ADMIN) {
        return denied(
          "ADMIN_REQUIRED",
          "An admin must resolve a dispute on a payment made by a manager.",
        );
      }
      return ALLOWED;
  }
};

// ---------- Combined check ----------

export interface IEvaluateActionInput {
  action: SettlementAction;
  status: SettlementStatus;
  context: ISettlementPolicyContext;
  outcome?: SettlementResolutionOutcome;
}

// Authorization first (403), then state (409).
export const evaluateSettlementAction = (
  input: IEvaluateActionInput,
): IPolicyDenied | ITransitionAllowed => {
  const actor = checkActor(input.action, input.context);
  if (!actor.allowed) return actor;

  return checkTransition(input.action, input.status, input.outcome);
};

// For the UI and API responses: which actions can this actor take right now?
export const getAvailableActions = (
  status: SettlementStatus,
  context: ISettlementPolicyContext,
): SettlementAction[] =>
  SETTLEMENT_ACTION.filter(
    (action) =>
      evaluateSettlementAction({
        action,
        status,
        context,
        ...(action === "RESOLVE_DISPUTE" && {
          outcome: "VERIFIED_COMPLETED" as const,
        }),
      }).allowed,
  );

// ---------- New attempt eligibility ----------

export interface INewAttemptEligibilityInput {
  previousStatus: SettlementStatus;
  previousResolutionType: SettlementResolutionOutcome | null;
  hasMarkedPaidConfirmation: boolean;
}

/**
 * A replacement attempt is allowed only when the previous attempt is
 * CANCELLED and there is no unresolved payment: either the resolution says
 * no payment or refunded/reversed, or it was cancelled while PENDING and
 * nobody ever marked it paid.
 */
export const checkNewAttemptEligibility = (
  input: INewAttemptEligibilityInput,
): IPolicyDenied | IActorAllowed => {
  if (input.previousStatus !== "CANCELLED") {
    return denied(
      "NEW_ATTEMPT_NOT_ALLOWED",
      `A new attempt needs a CANCELLED settlement, but it is ${input.previousStatus}.`,
    );
  }

  const resolved =
    input.previousResolutionType === "CANCELLED_NO_PAYMENT" ||
    input.previousResolutionType === "REFUNDED_OR_REVERSED";
  const neverPaid =
    input.previousResolutionType === null && !input.hasMarkedPaidConfirmation;

  if (!resolved && !neverPaid) {
    return denied(
      "NEW_ATTEMPT_NOT_ALLOWED",
      "The previous payment is not resolved yet. Resolve the dispute first.",
    );
  }

  return ALLOWED;
};
