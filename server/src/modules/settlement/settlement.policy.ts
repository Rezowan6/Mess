import {
  SETTLEMENT_RESOLUTION_OUTCOME,
  type SettlementResolutionOutcome,
  type SettlementStatus,
} from "./settlement.interface.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";

/**
 * Single source of truth for settlement state transitions and for who may
 * confirm payments and resolve disputes. Pure functions only: no database,
 * no HTTP, no logging. Changing a business rule should only require changing
 * this file.
 *
 * Confirmation authority (who may confirm or reject receipt):
 * - payer is a manager: only an admin (the admin need not be a party)
 * - otherwise: the payee
 * - nobody confirms their own payment
 *
 * Dispute resolution authority:
 * - payer is a manager: only an admin
 * - payer is an admin: only a manager, never the same admin
 * - otherwise: a manager or an admin (existing RBAC)
 * - nobody resolves a dispute on their own payment
 * - when nobody is eligible, the dispute is escalated manually and stays
 *   DISPUTED. Nothing here ever resolves a dispute automatically.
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
  "ESCALATE_DISPUTE",
  "NEW_ATTEMPT",
] as const;

export type SettlementAction = (typeof SETTLEMENT_ACTION)[number];

export type SettlementPolicyDenyCode =
  | "INVALID_TRANSITION"
  | "OUTCOME_REQUIRED"
  | "OUTCOME_NOT_ALLOWED"
  | "NEW_ATTEMPT_NOT_ALLOWED"
  | "ESCALATION_NOT_NEEDED"
  | "ROLE_NOT_ALLOWED"
  | "NOT_A_PARTY"
  | "ADMIN_REQUIRED"
  | "MANAGER_REQUIRED"
  | "SELF_CONFIRMATION_NOT_ALLOWED"
  | "SELF_RESOLUTION_NOT_ALLOWED";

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
  "ESCALATION_NOT_NEEDED",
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
  // Escalation records a manual review request; the status does not change
  ESCALATE_DISPUTE: { from: ["DISPUTED"], to: "DISPUTED" },
  // The previous attempt stays CANCELLED. "to" is the status of the NEW attempt.
  // Eligibility is checked by checkNewAttemptEligibility, not by checkTransition.
  NEW_ATTEMPT: { from: ["CANCELLED"], to: "PENDING" },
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
export interface INewAttemptFacts {
  previousResolutionType: SettlementResolutionOutcome | null;
  hasMarkedPaid: boolean;
  // Only the list view supplies this. The create service must not (idempotent retry).
  hasActiveAttempt?: boolean;
}

export interface ISettlementPolicyContext {
  actorId: number;
  actorRole: MemberShipRole;
  payerId: number;
  payeeId: number;
  // Tenant role of the payer. The payer's role decides who has authority.
  payerRole: MemberShipRole;
  // Computed by the service from the active members (see
  // getEligibleResolverIds). Escalation is allowed only when this is false.
  hasEligibleResolver?: boolean;
  // The member the settlement belongs to (needed for NEW_ATTEMPT)
  memberId?: number;
  // Facts about the previous attempt. Needed only for NEW_ATTEMPT.
  newAttempt?: INewAttemptFacts;
}

export const requiresAdminConfirmationForSettlement = (
  context: Pick<ISettlementPolicyContext, "payerRole" | "payerId" | "memberId">,
): boolean =>
  requiresAdminConfirmation(context.payerRole) &&
  context.memberId === context.payerId;

const isManagerOrAdmin = (role: MemberShipRole): boolean =>
  role === ROLE_ADMIN || role === ROLE_MANAGER;

// A manager's own payment is never confirmed or resolved by a manager
export const requiresAdminConfirmation = (payerRole: MemberShipRole): boolean =>
  payerRole === ROLE_MANAGER;

// Used for both confirming and rejecting receipt
const checkConfirmationAuthority = (
  context: ISettlementPolicyContext,
): IPolicyDenied | IActorAllowed => {
  const { actorId, actorRole, payerId, payeeId, payerRole } = context;

  if (actorId === payerId) {
    return denied(
      "SELF_CONFIRMATION_NOT_ALLOWED",
      "The payer cannot confirm or reject their own payment.",
    );
  }

  if (requiresAdminConfirmationForSettlement(context)) {
    return actorRole === ROLE_ADMIN
      ? ALLOWED
      : denied(
          "ADMIN_REQUIRED",
          "Only an admin can confirm a manager's own payment.",
        );
  }

  return actorId === payeeId
    ? ALLOWED
    : denied("NOT_A_PARTY", "Only the settlement payee can confirm receipt.");
};

// The only place that decides who may resolve a dispute
const checkResolutionAuthority = (
  actorId: number,
  actorRole: MemberShipRole,
  payerId: number,
  payerRole: MemberShipRole,
): IPolicyDenied | IActorAllowed => {
  if (!isManagerOrAdmin(actorRole)) {
    return denied(
      "ROLE_NOT_ALLOWED",
      "Only tenant managers can resolve disputes.",
    );
  }
  if (actorId === payerId) {
    return denied(
      "SELF_RESOLUTION_NOT_ALLOWED",
      "The payer cannot resolve a dispute on their own payment.",
    );
  }
  if (payerRole === ROLE_MANAGER && actorRole !== ROLE_ADMIN) {
    return denied(
      "ADMIN_REQUIRED",
      "Only an admin can resolve a dispute on a payment made by a manager.",
    );
  }
  if (payerRole === ROLE_ADMIN && actorRole !== ROLE_MANAGER) {
    return denied(
      "MANAGER_REQUIRED",
      "Only a manager can resolve a dispute on a payment made by an admin.",
    );
  }
  return ALLOWED;
};

export interface IResolverCandidate {
  userId: number;
  role: MemberShipRole;
}

/**
 * Which of the given active members may resolve a dispute for this payer?
 * An empty list means manual escalation is needed.
 */
export const getEligibleResolverIds = (input: {
  payerId: number;
  payerRole: MemberShipRole;
  candidates: readonly IResolverCandidate[];
}): number[] =>
  input.candidates
    .filter(
      (candidate) =>
        checkResolutionAuthority(
          candidate.userId,
          candidate.role,
          input.payerId,
          input.payerRole,
        ).allowed,
    )
    .map((candidate) => candidate.userId);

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
    case "REJECT":
      return checkConfirmationAuthority(context);

    // Kept for the existing approve endpoint: same authority as confirming,
    // but only for a payment made by a manager.
    case "ADMIN_APPROVE":
      if (actorRole !== ROLE_ADMIN) {
        return denied(
          "ADMIN_REQUIRED",
          "Only an admin can approve this payment.",
        );
      }
      if (!requiresAdminConfirmationForSettlement(context)) {
        return denied(
          "ROLE_NOT_ALLOWED",
          "Admin approval applies only to a manager's own payment.",
        );
      }
      return checkConfirmationAuthority(context);

    case "DISPUTE":
      return isPayer || isPayee
        ? ALLOWED
        : denied("NOT_A_PARTY", "Only a settlement party can raise a dispute.");

    case "RESOLVE_DISPUTE":
      return checkResolutionAuthority(actorId, actorRole, payerId, payerRole);

    case "ESCALATE_DISPUTE":
      if (!isPayer && !isPayee && !isManagerOrAdmin(actorRole)) {
        return denied(
          "NOT_A_PARTY",
          "Only a settlement party or a tenant manager can escalate a dispute.",
        );
      }
      if (context.hasEligibleResolver !== false) {
        return denied(
          "ESCALATION_NOT_NEEDED",
          "An eligible resolver exists, so the dispute cannot be escalated.",
        );
      }

    case "NEW_ATTEMPT":
      return isPayer ||
        isPayee ||
        (context.memberId !== undefined && actorId === context.memberId) ||
        isManagerOrAdmin(actorRole)
        ? ALLOWED
        : denied(
            "NOT_A_PARTY",
            "Only a settlement party or tenant manager can create a new attempt.",
          );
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

  if (input.action === "NEW_ATTEMPT") {
    const facts = input.context.newAttempt;
    if (!facts) {
      return denied(
        "NEW_ATTEMPT_NOT_ALLOWED",
        "New attempt facts are required to check eligibility.",
      );
    }

    const eligibility = checkNewAttemptEligibility({
      previousStatus: input.status,
      previousResolutionType: facts.previousResolutionType,
      hasMarkedPaidConfirmation: facts.hasMarkedPaid,
      ...(facts.hasActiveAttempt !== undefined && {
        hasActiveAttempt: facts.hasActiveAttempt,
      }),
    });
    if (!eligibility.allowed) return eligibility;

    return {
      allowed: true,
      next: SETTLEMENT_TRANSITIONS.NEW_ATTEMPT.to ?? input.status,
    };
  }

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
  hasActiveAttempt?: boolean;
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
      "A new attempt cannot be created while the previous payment remains unresolved.",
    );
  }
  if (input.hasActiveAttempt) {
    return denied(
      "NEW_ATTEMPT_NOT_ALLOWED",
      "An active settlement already exists for this member and meal session.",
    );
  }

  return ALLOWED;
};
