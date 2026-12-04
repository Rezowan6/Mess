import { describe, expect, it } from "vitest";
import {
  checkNewAttemptEligibility,
  evaluateSettlementAction,
  getAvailableActions,
  getPolicyDenialStatus,
  type ISettlementPolicyContext,
} from "./settlement.policy.js";

const context = (
  overrides: Partial<ISettlementPolicyContext> = {},
): ISettlementPolicyContext => ({
  actorId: 1,
  actorRole: "member",
  payerId: 1,
  payeeId: 2,
  payerRole: "member",
  memberId: 1,
  newAttempt: { previousResolutionType: null, hasMarkedPaid: false },
  ...overrides,
});

const evaluate = (
  status: Parameters<typeof evaluateSettlementAction>[0]["status"],
  ctx: ISettlementPolicyContext,
) => evaluateSettlementAction({ action: "NEW_ATTEMPT", status, context: ctx });

describe("NEW_ATTEMPT policy", () => {
  it("allows the payer after CANCELLED_NO_PAYMENT", () => {
    const result = evaluate(
      "CANCELLED",
      context({
        newAttempt: {
          previousResolutionType: "CANCELLED_NO_PAYMENT",
          hasMarkedPaid: true,
        },
      }),
    );
    expect(result).toEqual({ allowed: true, next: "PENDING" });
  });

  it("allows after REFUNDED_OR_REVERSED", () => {
    const result = evaluate(
      "CANCELLED",
      context({
        newAttempt: {
          previousResolutionType: "REFUNDED_OR_REVERSED",
          hasMarkedPaid: true,
        },
      }),
    );
    expect(result.allowed).toBe(true);
  });

  it("allows when it was cancelled while PENDING and never paid", () => {
    expect(evaluate("CANCELLED", context()).allowed).toBe(true);
  });

  it("denies (409) when a payment was marked but never resolved", () => {
    const result = evaluate(
      "CANCELLED",
      context({
        newAttempt: { previousResolutionType: null, hasMarkedPaid: true },
      }),
    );
    expect(result).toMatchObject({
      allowed: false,
      code: "NEW_ATTEMPT_NOT_ALLOWED",
    });
    if (!result.allowed) expect(getPolicyDenialStatus(result.code)).toBe(409);
  });

  it("denies when an active attempt already exists", () => {
    const result = evaluate(
      "CANCELLED",
      context({
        newAttempt: {
          previousResolutionType: null,
          hasMarkedPaid: false,
          hasActiveAttempt: true,
        },
      }),
    );
    expect(result).toMatchObject({ allowed: false });
  });

  it.each([
    "PENDING",
    "AWAITING_CONFIRMATION",
    "COMPLETED",
    "DISPUTED",
  ] as const)("denies when the previous status is %s", (status) => {
    expect(evaluate(status, context())).toMatchObject({
      allowed: false,
      code: "NEW_ATTEMPT_NOT_ALLOWED",
    });
  });

  it("denies when the facts are missing", () => {
    const { newAttempt: _omit, ...withoutFacts } = context();
    expect(evaluate("CANCELLED", withoutFacts)).toMatchObject({
      allowed: false,
      code: "NEW_ATTEMPT_NOT_ALLOWED",
    });
  });

  it("denies a stranger with 403 before it checks the state", () => {
    const result = evaluate(
      "PENDING",
      context({ actorId: 9, actorRole: "member" }),
    );
    expect(result).toMatchObject({ allowed: false, code: "NOT_A_PARTY" });
    if (!result.allowed) expect(getPolicyDenialStatus(result.code)).toBe(403);
  });

  it("allows the member of the settlement and any manager", () => {
    expect(
      evaluate("CANCELLED", context({ actorId: 5, memberId: 5 })).allowed,
    ).toBe(true);
    expect(
      evaluate("CANCELLED", context({ actorId: 9, actorRole: "manager" }))
        .allowed,
    ).toBe(true);
  });
});

describe("NEW_ATTEMPT in getAvailableActions", () => {
  it("is listed for an eligible CANCELLED settlement", () => {
    expect(getAvailableActions("CANCELLED", context())).toContain(
      "NEW_ATTEMPT",
    );
  });

  it("is not listed when the facts are missing", () => {
    const { newAttempt: _omit, ...withoutFacts } = context();
    expect(getAvailableActions("CANCELLED", withoutFacts)).not.toContain(
      "NEW_ATTEMPT",
    );
  });

  it("is never listed for other statuses", () => {
    for (const status of [
      "PENDING",
      "AWAITING_CONFIRMATION",
      "COMPLETED",
      "DISPUTED",
    ] as const) {
      expect(getAvailableActions(status, context())).not.toContain(
        "NEW_ATTEMPT",
      );
    }
  });
});

describe("checkNewAttemptEligibility (unchanged callers)", () => {
  it("still works without hasActiveAttempt", () => {
    expect(
      checkNewAttemptEligibility({
        previousStatus: "CANCELLED",
        previousResolutionType: null,
        hasMarkedPaidConfirmation: false,
      }).allowed,
    ).toBe(true);
  });
});
