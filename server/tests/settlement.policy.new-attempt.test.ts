import assert from "node:assert/strict";
import test from "node:test";
import type {
  SettlementResolutionOutcome,
  SettlementStatus,
} from "../src/modules/settlement/settlement.interface.js";
import {
  checkNewAttemptEligibility,
  evaluateSettlementAction,
  getAvailableActions,
  getPolicyDenialStatus,
  type IPolicyDenied,
  type ISettlementPolicyContext,
} from "../src/modules/settlement/settlement.policy.js";

const codeOf = (result: IPolicyDenied | { allowed: true }) =>
  result.allowed ? null : result.code;

// Default: member 10 (the settlement member) pays manager 20.
// No newAttempt facts, so each test says exactly what it needs.
const makeContext = (
  overrides: Partial<ISettlementPolicyContext> = {},
): ISettlementPolicyContext => ({
  actorId: 10,
  actorRole: "member",
  payerId: 10,
  payeeId: 20,
  payerRole: "member",
  memberId: 10,
  ...overrides,
});

const withFacts = (
  previousResolutionType: SettlementResolutionOutcome | null,
  hasMarkedPaid: boolean,
  hasActiveAttempt?: boolean,
  overrides: Partial<ISettlementPolicyContext> = {},
) =>
  makeContext({
    newAttempt: {
      previousResolutionType,
      hasMarkedPaid,
      ...(hasActiveAttempt !== undefined && { hasActiveAttempt }),
    },
    ...overrides,
  });

const evaluate = (
  status: SettlementStatus,
  context: ISettlementPolicyContext,
) => evaluateSettlementAction({ action: "NEW_ATTEMPT", status, context });

test("new attempt is allowed after a resolved cancellation and starts as PENDING", () => {
  for (const outcome of [
    "CANCELLED_NO_PAYMENT",
    "REFUNDED_OR_REVERSED",
  ] as const) {
    const result = evaluate("CANCELLED", withFacts(outcome, true));
    assert.equal(result.allowed, true, outcome);
    if (result.allowed) assert.equal(result.next, "PENDING", outcome);
  }
});

test("new attempt is allowed when it was cancelled while PENDING and never paid", () => {
  assert.equal(evaluate("CANCELLED", withFacts(null, false)).allowed, true);
});

test("new attempt is refused while a marked payment is unresolved", () => {
  const result = evaluate("CANCELLED", withFacts(null, true));

  assert.equal(codeOf(result), "NEW_ATTEMPT_NOT_ALLOWED");
  if (!result.allowed) assert.equal(getPolicyDenialStatus(result.code), 409);
});

test("new attempt is refused while another attempt is active", () => {
  assert.equal(
    codeOf(evaluate("CANCELLED", withFacts(null, false, true))),
    "NEW_ATTEMPT_NOT_ALLOWED",
  );
  // An unknown value is not a refusal: the create service relies on this
  // so an idempotent retry can still return the existing attempt
  assert.equal(evaluate("CANCELLED", withFacts(null, false)).allowed, true);
  assert.equal(
    evaluate("CANCELLED", withFacts(null, false, false)).allowed,
    true,
  );
});

test("new attempt needs a CANCELLED settlement", () => {
  for (const status of [
    "PENDING",
    "PAID",
    "AWAITING_CONFIRMATION",
    "COMPLETED",
    "DISPUTED",
    "EXPIRED",
  ] as const) {
    assert.equal(
      codeOf(evaluate(status, withFacts(null, false))),
      "NEW_ATTEMPT_NOT_ALLOWED",
      status,
    );
  }
});

test("new attempt is refused when the facts are missing", () => {
  assert.equal(
    codeOf(evaluate("CANCELLED", makeContext())),
    "NEW_ATTEMPT_NOT_ALLOWED",
  );
});

test("new attempt: a stranger gets 403 before the state is checked", () => {
  const stranger = withFacts(null, false, undefined, {
    actorId: 99,
    actorRole: "member",
  });

  // Even on a status that would be a 409 for a party
  for (const status of ["PENDING", "CANCELLED"] as const) {
    const result = evaluate(status, stranger);

    assert.equal(codeOf(result), "NOT_A_PARTY", status);
    if (!result.allowed) assert.equal(getPolicyDenialStatus(result.code), 403);
  }
});

test("new attempt: the member, the payee and any manager or admin may start it", () => {
  const facts = withFacts(null, false);

  // The payer who is the member
  assert.equal(evaluate("CANCELLED", facts).allowed, true);
  // The payee manager
  assert.equal(
    evaluate("CANCELLED", { ...facts, actorId: 20, actorRole: "manager" })
      .allowed,
    true,
  );
  // A member who is neither payer nor payee, but the settlement member
  assert.equal(
    evaluate("CANCELLED", {
      ...facts,
      actorId: 5,
      payerId: 20,
      payeeId: 5,
      memberId: 5,
    }).allowed,
    true,
  );
  // A manager and an admin who are not parties
  assert.equal(
    evaluate("CANCELLED", { ...facts, actorId: 99, actorRole: "manager" })
      .allowed,
    true,
  );
  assert.equal(
    evaluate("CANCELLED", { ...facts, actorId: 98, actorRole: "admin" })
      .allowed,
    true,
  );
});

test("available actions list NEW_ATTEMPT only for an eligible cancelled settlement", () => {
  assert.deepEqual(getAvailableActions("CANCELLED", withFacts(null, false)), [
    "NEW_ATTEMPT",
  ]);
  assert.deepEqual(
    getAvailableActions("CANCELLED", withFacts("CANCELLED_NO_PAYMENT", true)),
    ["NEW_ATTEMPT"],
  );

  // Not eligible
  assert.deepEqual(getAvailableActions("CANCELLED", withFacts(null, true)), []);
  assert.deepEqual(
    getAvailableActions("CANCELLED", withFacts(null, false, true)),
    [],
  );
  // Facts not supplied
  assert.deepEqual(getAvailableActions("CANCELLED", makeContext()), []);
  // A stranger
  assert.deepEqual(
    getAvailableActions(
      "CANCELLED",
      withFacts(null, false, undefined, { actorId: 99, actorRole: "member" }),
    ),
    [],
  );
});

test("other statuses never list NEW_ATTEMPT, even with facts", () => {
  for (const status of [
    "PENDING",
    "AWAITING_CONFIRMATION",
    "COMPLETED",
    "DISPUTED",
    "EXPIRED",
  ] as const) {
    assert.equal(
      getAvailableActions(status, withFacts(null, false)).includes(
        "NEW_ATTEMPT",
      ),
      false,
      status,
    );
  }
});

test("the eligibility check keeps working for callers without hasActiveAttempt", () => {
  assert.equal(
    checkNewAttemptEligibility({
      previousStatus: "CANCELLED",
      previousResolutionType: null,
      hasMarkedPaidConfirmation: false,
    }).allowed,
    true,
  );
  assert.equal(
    codeOf(
      checkNewAttemptEligibility({
        previousStatus: "CANCELLED",
        previousResolutionType: null,
        hasMarkedPaidConfirmation: false,
        hasActiveAttempt: true,
      }),
    ),
    "NEW_ATTEMPT_NOT_ALLOWED",
  );
});
