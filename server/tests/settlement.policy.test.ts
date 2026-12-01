import assert from "node:assert/strict";
import test from "node:test";
import {
  SETTLEMENT_RESOLUTION_OUTCOME,
  SETTLEMENT_STATUS,
  type SettlementResolutionOutcome,
  type SettlementStatus,
} from "../src/modules/settlement/settlement.interface.js";
import {
  RESOLUTION_OUTCOME_RULES,
  SETTLEMENT_ACTION,
  TERMINAL_SETTLEMENT_STATUSES,
  checkActor,
  checkNewAttemptEligibility,
  checkTransition,
  evaluateSettlementAction,
  getAvailableActions,
  getPolicyDenialStatus,
  isResolutionReferenceRequired,
  isSettlementTerminal,
  requiresAdminConfirmation,
  type IPolicyDenied,
  type ISettlementPolicyContext,
  type SettlementAction,
} from "../src/modules/settlement/settlement.policy.js";

const codeOf = (result: IPolicyDenied | { allowed: true }) =>
  result.allowed ? null : result.code;

const OUTCOME: SettlementResolutionOutcome = "VERIFIED_COMPLETED";

// Default: member 10 pays manager 20 (the normal collection flow)
const makeContext = (
  overrides: Partial<ISettlementPolicyContext> = {},
): ISettlementPolicyContext => ({
  actorId: 10,
  actorRole: "member",
  payerId: 10,
  payeeId: 20,
  payerRole: "member",
  ...overrides,
});

// Manager 20 pays admin 30 (the manager's own dues)
const managerPays = (overrides: Partial<ISettlementPolicyContext> = {}) =>
  makeContext({
    actorId: 30,
    actorRole: "admin",
    payerId: 20,
    payerRole: "manager",
    payeeId: 30,
    ...overrides,
  });

test("transition table allows each action only from the expected statuses", () => {
  const expectedFrom: Record<SettlementAction, SettlementStatus[]> = {
    UPDATE: ["PENDING"],
    CANCEL: ["PENDING"],
    MARK_PAID: ["PENDING"],
    CONFIRM_RECEIVED: ["AWAITING_CONFIRMATION"],
    ADMIN_APPROVE: ["AWAITING_CONFIRMATION"],
    REJECT: ["AWAITING_CONFIRMATION"],
    DISPUTE: ["PENDING", "PAID", "AWAITING_CONFIRMATION"],
    RESOLVE_DISPUTE: ["DISPUTED"],
  };

  for (const action of SETTLEMENT_ACTION) {
    for (const status of SETTLEMENT_STATUS) {
      const result = checkTransition(
        action,
        status,
        action === "RESOLVE_DISPUTE" ? OUTCOME : undefined,
      );
      assert.equal(
        result.allowed,
        expectedFrom[action].includes(status),
        `${action} from ${status}`,
      );
    }
  }
});

test("terminal statuses allow no action at all", () => {
  assert.deepEqual(
    [...TERMINAL_SETTLEMENT_STATUSES],
    ["COMPLETED", "CANCELLED", "EXPIRED"],
  );

  for (const status of TERMINAL_SETTLEMENT_STATUSES) {
    assert.equal(isSettlementTerminal(status), true);
    for (const action of SETTLEMENT_ACTION) {
      const result = checkTransition(
        action,
        status,
        action === "RESOLVE_DISPUTE" ? OUTCOME : undefined,
      );
      assert.equal(
        codeOf(result),
        "INVALID_TRANSITION",
        `${action} on ${status}`,
      );
    }
  }

  assert.equal(isSettlementTerminal("DISPUTED"), false);
  assert.equal(isSettlementTerminal("PAID"), false);
});

test("each allowed action moves to the documented next status", () => {
  const cases: [SettlementAction, SettlementStatus, SettlementStatus][] = [
    ["UPDATE", "PENDING", "PENDING"],
    ["CANCEL", "PENDING", "CANCELLED"],
    ["MARK_PAID", "PENDING", "AWAITING_CONFIRMATION"],
    ["CONFIRM_RECEIVED", "AWAITING_CONFIRMATION", "COMPLETED"],
    ["ADMIN_APPROVE", "AWAITING_CONFIRMATION", "COMPLETED"],
    ["REJECT", "AWAITING_CONFIRMATION", "DISPUTED"],
    ["DISPUTE", "PENDING", "DISPUTED"],
    ["DISPUTE", "PAID", "DISPUTED"],
    ["DISPUTE", "AWAITING_CONFIRMATION", "DISPUTED"],
  ];

  for (const [action, from, to] of cases) {
    const result = checkTransition(action, from);
    assert.equal(result.allowed, true, `${action} from ${from}`);
    if (result.allowed) assert.equal(result.next, to, `${action} from ${from}`);
  }
});

test("dispute resolution maps each outcome to its final status", () => {
  const cases: [SettlementResolutionOutcome, SettlementStatus][] = [
    ["VERIFIED_COMPLETED", "COMPLETED"],
    ["CANCELLED_NO_PAYMENT", "CANCELLED"],
    ["REFUNDED_OR_REVERSED", "CANCELLED"],
  ];

  for (const [outcome, expected] of cases) {
    const result = checkTransition("RESOLVE_DISPUTE", "DISPUTED", outcome);
    assert.equal(result.allowed, true);
    if (result.allowed) assert.equal(result.next, expected);
  }

  assert.equal(
    codeOf(checkTransition("RESOLVE_DISPUTE", "DISPUTED")),
    "OUTCOME_REQUIRED",
  );
  assert.equal(
    codeOf(checkTransition("CANCEL", "PENDING", OUTCOME)),
    "OUTCOME_NOT_ALLOWED",
  );
  assert.equal(
    codeOf(checkTransition("RESOLVE_DISPUTE", "DISPUTED", "BOGUS" as never)),
    "OUTCOME_NOT_ALLOWED",
  );
  assert.equal(
    codeOf(checkTransition("RESOLVE_DISPUTE", "PENDING", OUTCOME)),
    "INVALID_TRANSITION",
  );
});

test("outcome rules cover exactly the declared outcomes and require evidence where money moved", () => {
  assert.deepEqual(
    Object.keys(RESOLUTION_OUTCOME_RULES).sort(),
    [...SETTLEMENT_RESOLUTION_OUTCOME].sort(),
  );
  assert.equal(isResolutionReferenceRequired("VERIFIED_COMPLETED"), true);
  assert.equal(isResolutionReferenceRequired("REFUNDED_OR_REVERSED"), true);
  assert.equal(isResolutionReferenceRequired("CANCELLED_NO_PAYMENT"), false);
});

test("denial codes map to 409 for state problems and 403 for authorization", () => {
  assert.equal(getPolicyDenialStatus("INVALID_TRANSITION"), 409);
  assert.equal(getPolicyDenialStatus("OUTCOME_REQUIRED"), 409);
  assert.equal(getPolicyDenialStatus("OUTCOME_NOT_ALLOWED"), 409);
  assert.equal(getPolicyDenialStatus("NEW_ATTEMPT_NOT_ALLOWED"), 409);
  assert.equal(getPolicyDenialStatus("ROLE_NOT_ALLOWED"), 403);
  assert.equal(getPolicyDenialStatus("NOT_A_PARTY"), 403);
  assert.equal(getPolicyDenialStatus("ADMIN_REQUIRED"), 403);
  assert.equal(getPolicyDenialStatus("SELF_CONFIRMATION_NOT_ALLOWED"), 403);
});

test("only a manager payer requires admin confirmation", () => {
  assert.equal(requiresAdminConfirmation("manager"), true);
  assert.equal(requiresAdminConfirmation("member"), false);
  assert.equal(requiresAdminConfirmation("admin"), false);
  assert.equal(requiresAdminConfirmation("messMalik"), false);
});

test("update and cancel are for managers and admins only", () => {
  for (const action of ["UPDATE", "CANCEL"] as const) {
    assert.equal(
      checkActor(action, makeContext({ actorId: 99, actorRole: "manager" }))
        .allowed,
      true,
    );
    assert.equal(
      checkActor(action, makeContext({ actorId: 99, actorRole: "admin" }))
        .allowed,
      true,
    );
    assert.equal(codeOf(checkActor(action, makeContext())), "ROLE_NOT_ALLOWED");
  }
});

test("only the payer can mark a payment as paid", () => {
  assert.equal(checkActor("MARK_PAID", makeContext()).allowed, true);
  assert.equal(
    codeOf(
      checkActor(
        "MARK_PAID",
        makeContext({ actorId: 20, actorRole: "manager" }),
      ),
    ),
    "NOT_A_PARTY",
  );
  assert.equal(
    codeOf(checkActor("MARK_PAID", makeContext({ actorId: 99 }))),
    "NOT_A_PARTY",
  );
});

test("rule 1: when a member or an admin pays, the manager payee confirms", () => {
  // Member 10 pays manager 20
  assert.equal(
    checkActor(
      "CONFIRM_RECEIVED",
      makeContext({ actorId: 20, actorRole: "manager" }),
    ).allowed,
    true,
  );
  // Admin 30 pays manager 20
  assert.equal(
    checkActor(
      "CONFIRM_RECEIVED",
      makeContext({
        actorId: 20,
        actorRole: "manager",
        payerId: 30,
        payerRole: "admin",
      }),
    ).allowed,
    true,
  );
  // An outsider cannot confirm
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        makeContext({ actorId: 99, actorRole: "manager" }),
      ),
    ),
    "NOT_A_PARTY",
  );
});

test("rule 2: when a manager pays, only an admin confirms", () => {
  // Admin 30 is the payee: both confirm and approve are allowed
  assert.equal(checkActor("CONFIRM_RECEIVED", managerPays()).allowed, true);
  assert.equal(checkActor("ADMIN_APPROVE", managerPays()).allowed, true);

  // Another manager 21 is the payee: a manager cannot confirm a manager's payment
  const otherManagerPayee = managerPays({
    actorId: 21,
    actorRole: "manager",
    payeeId: 21,
  });
  assert.equal(
    codeOf(checkActor("CONFIRM_RECEIVED", otherManagerPayee)),
    "ADMIN_REQUIRED",
  );
  assert.equal(
    codeOf(checkActor("ADMIN_APPROVE", otherManagerPayee)),
    "ADMIN_REQUIRED",
  );

  // Admin approval does not apply when the payer is not a manager
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        makeContext({ actorId: 30, actorRole: "admin", payeeId: 30 }),
      ),
    ),
    "ROLE_NOT_ALLOWED",
  );

  // Existing flow kept: a manager paying out a member's balance, the member payee confirms
  assert.equal(
    checkActor(
      "CONFIRM_RECEIVED",
      makeContext({
        actorId: 10,
        actorRole: "member",
        payerId: 20,
        payerRole: "manager",
        payeeId: 10,
      }),
    ).allowed,
    true,
  );
});

test("rule 3: nobody confirms or approves their own payment", () => {
  // Member payer
  assert.equal(
    codeOf(checkActor("CONFIRM_RECEIVED", makeContext())),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Admin payer
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        makeContext({
          actorId: 30,
          actorRole: "admin",
          payerId: 30,
          payerRole: "admin",
        }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Manager payer
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        managerPays({ actorId: 20, actorRole: "manager" }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Admin approval by the payer is also blocked
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        managerPays({ actorId: 20, actorRole: "admin", payerId: 20 }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
});

test("reject is for the payee and dispute is for either party", () => {
  assert.equal(
    checkActor("REJECT", makeContext({ actorId: 20, actorRole: "manager" }))
      .allowed,
    true,
  );
  assert.equal(codeOf(checkActor("REJECT", makeContext())), "NOT_A_PARTY");

  assert.equal(checkActor("DISPUTE", makeContext()).allowed, true);
  assert.equal(
    checkActor("DISPUTE", makeContext({ actorId: 20, actorRole: "manager" }))
      .allowed,
    true,
  );
  assert.equal(
    codeOf(
      checkActor("DISPUTE", makeContext({ actorId: 99, actorRole: "manager" })),
    ),
    "NOT_A_PARTY",
  );
});

test("dispute resolution follows RBAC, and a manager payer needs an admin", () => {
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      makeContext({ actorId: 99, actorRole: "manager" }),
    ).allowed,
    true,
  );
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      makeContext({ actorId: 99, actorRole: "admin" }),
    ).allowed,
    true,
  );
  assert.equal(
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        makeContext({ actorId: 99, actorRole: "member" }),
      ),
    ),
    "ROLE_NOT_ALLOWED",
  );
  assert.equal(
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        managerPays({ actorId: 99, actorRole: "manager" }),
      ),
    ),
    "ADMIN_REQUIRED",
  );
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      managerPays({ actorId: 99, actorRole: "admin" }),
    ).allowed,
    true,
  );
});

test("evaluation checks the actor before the state", () => {
  // A member cancelling a completed settlement is a 403 case, not a 409 case
  assert.equal(
    codeOf(
      evaluateSettlementAction({
        action: "CANCEL",
        status: "COMPLETED",
        context: makeContext(),
      }),
    ),
    "ROLE_NOT_ALLOWED",
  );
  // A manager doing the same gets the state error
  assert.equal(
    codeOf(
      evaluateSettlementAction({
        action: "CANCEL",
        status: "COMPLETED",
        context: makeContext({ actorId: 99, actorRole: "manager" }),
      }),
    ),
    "INVALID_TRANSITION",
  );
});

test("evaluation returns the next status when both checks pass", () => {
  const result = evaluateSettlementAction({
    action: "MARK_PAID",
    status: "PENDING",
    context: makeContext(),
  });
  assert.equal(result.allowed, true);
  if (result.allowed) assert.equal(result.next, "AWAITING_CONFIRMATION");

  const resolved = evaluateSettlementAction({
    action: "RESOLVE_DISPUTE",
    status: "DISPUTED",
    context: makeContext({ actorId: 99, actorRole: "manager" }),
    outcome: "CANCELLED_NO_PAYMENT",
  });
  assert.equal(resolved.allowed, true);
  if (resolved.allowed) assert.equal(resolved.next, "CANCELLED");
});

test("available actions give every actor a next step except where an admin is needed", () => {
  assert.deepEqual(getAvailableActions("PENDING", makeContext()), [
    "MARK_PAID",
    "DISPUTE",
  ]);
  assert.deepEqual(
    getAvailableActions(
      "AWAITING_CONFIRMATION",
      makeContext({ actorId: 20, actorRole: "manager" }),
    ),
    ["CONFIRM_RECEIVED", "REJECT", "DISPUTE"],
  );
  assert.deepEqual(
    getAvailableActions("AWAITING_CONFIRMATION", managerPays()),
    ["CONFIRM_RECEIVED", "ADMIN_APPROVE", "REJECT", "DISPUTE"],
  );
  assert.deepEqual(
    getAvailableActions(
      "DISPUTED",
      makeContext({ actorId: 99, actorRole: "manager" }),
    ),
    ["RESOLVE_DISPUTE"],
  );
  assert.deepEqual(
    getAvailableActions(
      "DISPUTED",
      managerPays({ actorId: 99, actorRole: "manager" }),
    ),
    [],
  );
  assert.deepEqual(
    getAvailableActions(
      "DISPUTED",
      managerPays({ actorId: 99, actorRole: "admin" }),
    ),
    ["RESOLVE_DISPUTE"],
  );
  assert.deepEqual(
    getAvailableActions(
      "COMPLETED",
      makeContext({ actorId: 99, actorRole: "admin" }),
    ),
    [],
  );
});

test("a new attempt needs a cancelled settlement with no unresolved payment", () => {
  assert.equal(
    checkNewAttemptEligibility({
      previousStatus: "CANCELLED",
      previousResolutionType: "CANCELLED_NO_PAYMENT",
      hasMarkedPaidConfirmation: true,
    }).allowed,
    true,
  );
  assert.equal(
    checkNewAttemptEligibility({
      previousStatus: "CANCELLED",
      previousResolutionType: "REFUNDED_OR_REVERSED",
      hasMarkedPaidConfirmation: true,
    }).allowed,
    true,
  );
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
        hasMarkedPaidConfirmation: true,
      }),
    ),
    "NEW_ATTEMPT_NOT_ALLOWED",
  );

  for (const status of [
    "PENDING",
    "PAID",
    "AWAITING_CONFIRMATION",
    "COMPLETED",
    "DISPUTED",
    "EXPIRED",
  ] as const) {
    assert.equal(
      codeOf(
        checkNewAttemptEligibility({
          previousStatus: status,
          previousResolutionType: null,
          hasMarkedPaidConfirmation: false,
        }),
      ),
      "NEW_ATTEMPT_NOT_ALLOWED",
      status,
    );
  }
});
