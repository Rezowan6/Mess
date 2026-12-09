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
  getEligibleResolverIds,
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

// Manager 20 pays; admin 30 is the payee. The actor defaults to the admin.
const managerPays = (overrides: Partial<ISettlementPolicyContext> = {}) =>
  makeContext({
    actorId: 30,
    actorRole: "admin",
    payerId: 20,
    payerRole: "manager",
    payeeId: 30,
    ...overrides,
  });

// Admin 30 pays manager 20
const adminPays = (overrides: Partial<ISettlementPolicyContext> = {}) =>
  makeContext({
    actorId: 20,
    actorRole: "manager",
    payerId: 30,
    payerRole: "admin",
    payeeId: 20,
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
    ESCALATE_DISPUTE: ["DISPUTED"],
    NEW_ATTEMPT: ["CANCELLED"],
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
      if (status === "CANCELLED" && action === "NEW_ATTEMPT") {
        continue;
      }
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
    ["ESCALATE_DISPUTE", "DISPUTED", "DISPUTED"],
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
  for (const code of [
    "INVALID_TRANSITION",
    "OUTCOME_REQUIRED",
    "OUTCOME_NOT_ALLOWED",
    "NEW_ATTEMPT_NOT_ALLOWED",
    "ESCALATION_NOT_NEEDED",
  ] as const) {
    assert.equal(getPolicyDenialStatus(code), 409, code);
  }
  for (const code of [
    "ROLE_NOT_ALLOWED",
    "NOT_A_PARTY",
    "ADMIN_REQUIRED",
    "MANAGER_REQUIRED",
    "SELF_CONFIRMATION_NOT_ALLOWED",
    "SELF_RESOLUTION_NOT_ALLOWED",
  ] as const) {
    assert.equal(getPolicyDenialStatus(code), 403, code);
  }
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

test("scenario: member payer, the payee manager confirms", () => {
  assert.equal(
    checkActor(
      "CONFIRM_RECEIVED",
      makeContext({ actorId: 20, actorRole: "manager" }),
    ).allowed,
    true,
  );
  // An outsider or a non-payee manager cannot confirm
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        makeContext({ actorId: 99, actorRole: "manager" }),
      ),
    ),
    "NOT_A_PARTY",
  );
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        makeContext({ actorId: 99, actorRole: "admin" }),
      ),
    ),
    "NOT_A_PARTY",
  );
});

test("scenario: admin payer, the payee manager confirms", () => {
  assert.equal(checkActor("CONFIRM_RECEIVED", adminPays()).allowed, true);
});

test("scenario: admin confirms a manager's own payment even when not a party", () => {
  const managerOwnPayment = managerPays({
    actorId: 31,
    memberId: 20,
    payeeId: 10,
  });

  assert.equal(checkActor("CONFIRM_RECEIVED", managerOwnPayment).allowed, true);
  assert.equal(checkActor("REJECT", managerOwnPayment).allowed, true);
  assert.equal(checkActor("ADMIN_APPROVE", managerOwnPayment).allowed, true);

  // For a manager paying another member's settlement, only the payee may act.
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        managerPays({ actorId: 31, payeeId: 10 }),
      ),
    ),
    "NOT_A_PARTY",
  );
});

test("scenario: manager pays another member, that member can confirm or reject", () => {
  const memberPayee = managerPays({
    actorId: 10,
    actorRole: "member",
    memberId: 10,
    payeeId: 10,
  });

  assert.equal(checkActor("CONFIRM_RECEIVED", memberPayee).allowed, true);

  assert.equal(checkActor("REJECT", memberPayee).allowed, true);

  assert.equal(checkActor("DISPUTE", memberPayee).allowed, true);
});

test("scenario: manager pays another member, unrelated member cannot confirm", () => {
  const outsider = managerPays({
    actorId: 11,
    actorRole: "member",
    memberId: 10,
    payeeId: 10,
  });

  assert.equal(codeOf(checkActor("CONFIRM_RECEIVED", outsider)), "NOT_A_PARTY");

  assert.equal(codeOf(checkActor("REJECT", outsider)), "NOT_A_PARTY");

  assert.equal(codeOf(checkActor("DISPUTE", outsider)), "NOT_A_PARTY");
});

test("scenario: manager pays their own settlement, only admin can confirm", () => {
  const managerOwnPayment = managerPays({
    actorId: 30,
    actorRole: "admin",
    memberId: 20,
    payerId: 20,
  });

  assert.equal(checkActor("CONFIRM_RECEIVED", managerOwnPayment).allowed, true);

  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        managerPays({
          actorId: 20,
          actorRole: "manager",
          memberId: 20,
          payerId: 20,
        }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
});

test("scenario: manager payer, a manager cannot confirm, not even themselves", () => {
  // Self-confirmation
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        managerPays({ actorId: 20, actorRole: "manager" }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Another manager who is the payee
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        managerPays({
          actorId: 21,
          actorRole: "manager",
          memberId: 20,
          payeeId: 21,
        }),
      ),
    ),
    "ADMIN_REQUIRED",
  );
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        managerPays({
          actorId: 21,
          actorRole: "manager",
          memberId: 20,
          payeeId: 21,
        }),
      ),
    ),
    "ADMIN_REQUIRED",
  );
});

test("nobody confirms, rejects or approves their own payment", () => {
  // Member payer
  assert.equal(
    codeOf(checkActor("CONFIRM_RECEIVED", makeContext())),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  assert.equal(
    codeOf(checkActor("REJECT", makeContext())),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Admin payer
  assert.equal(
    codeOf(
      checkActor(
        "CONFIRM_RECEIVED",
        adminPays({ actorId: 30, actorRole: "admin" }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
  // Admin approval by the payer
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        managerPays({
          actorId: 20,
          actorRole: "admin",
          memberId: 20,
          payerId: 20,
        }),
      ),
    ),
    "SELF_CONFIRMATION_NOT_ALLOWED",
  );
});

test("admin approval applies only to a manager payer", () => {
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        managerPays({ actorId: 20, actorRole: "manager" }),
      ),
    ),
    "ADMIN_REQUIRED",
  );
  assert.equal(
    checkActor(
      "ADMIN_APPROVE",
      managerPays({ actorId: 31, actorRole: "admin", memberId: 20 }),
    ).allowed,
    true,
  );
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        managerPays({ actorId: 30, actorRole: "admin" }),
      ),
    ),
    "ROLE_NOT_ALLOWED",
  );
  assert.equal(
    codeOf(
      checkActor(
        "ADMIN_APPROVE",
        makeContext({ actorId: 30, actorRole: "admin", payeeId: 30 }),
      ),
    ),
    "ROLE_NOT_ALLOWED",
  );
});

test("dispute is for either party and reject follows confirmation authority", () => {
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
  assert.equal(
    checkActor("REJECT", makeContext({ actorId: 20, actorRole: "manager" }))
      .allowed,
    true,
  );
});

test("scenario: manager payer, only an admin resolves the dispute", () => {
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
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        managerPays({ actorId: 99, actorRole: "member" }),
      ),
    ),
    "ROLE_NOT_ALLOWED",
  );
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      managerPays({ actorId: 99, actorRole: "admin" }),
    ).allowed,
    true,
  );
  // The paying manager cannot resolve their own dispute
  assert.equal(
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        managerPays({ actorId: 20, actorRole: "manager" }),
      ),
    ),
    "SELF_RESOLUTION_NOT_ALLOWED",
  );
});

test("scenario: manager payee, existing RBAC applies to dispute resolution", () => {
  // Member 10 pays manager 20: any manager or admin may resolve, including the payee manager
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      makeContext({ actorId: 20, actorRole: "manager" }),
    ).allowed,
    true,
  );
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
  // The paying member cannot resolve their own dispute
  assert.equal(
    codeOf(checkActor("RESOLVE_DISPUTE", makeContext())),
    "ROLE_NOT_ALLOWED",
  );
});

test("scenario: admin payer, another manager resolves and the same admin cannot", () => {
  assert.equal(
    checkActor(
      "RESOLVE_DISPUTE",
      adminPays({ actorId: 99, actorRole: "manager" }),
    ).allowed,
    true,
  );
  // The same admin
  assert.equal(
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        adminPays({ actorId: 30, actorRole: "admin" }),
      ),
    ),
    "SELF_RESOLUTION_NOT_ALLOWED",
  );
  // Another admin is not an eligible resolver
  assert.equal(
    codeOf(
      checkActor(
        "RESOLVE_DISPUTE",
        adminPays({ actorId: 31, actorRole: "admin" }),
      ),
    ),
    "MANAGER_REQUIRED",
  );
});

test("eligible resolvers are computed from the same authority rules", () => {
  const everyone = [
    { userId: 10, role: "member" as const },
    { userId: 20, role: "manager" as const },
    { userId: 21, role: "manager" as const },
    { userId: 30, role: "admin" as const },
    { userId: 31, role: "admin" as const },
  ];

  // Member payer: managers and admins
  assert.deepEqual(
    getEligibleResolverIds({
      payerId: 10,
      payerRole: "member",
      candidates: everyone,
    }),
    [20, 21, 30, 31],
  );
  // Manager payer 20: admins only
  assert.deepEqual(
    getEligibleResolverIds({
      payerId: 20,
      payerRole: "manager",
      candidates: everyone,
    }),
    [30, 31],
  );
  // Admin payer 30: managers only
  assert.deepEqual(
    getEligibleResolverIds({
      payerId: 30,
      payerRole: "admin",
      candidates: everyone,
    }),
    [20, 21],
  );
  // Admin payer and no manager in the tenant: nobody is eligible
  assert.deepEqual(
    getEligibleResolverIds({
      payerId: 30,
      payerRole: "admin",
      candidates: [
        { userId: 30, role: "admin" },
        { userId: 31, role: "admin" },
        { userId: 10, role: "member" },
      ],
    }),
    [],
  );
});

test("scenario: no eligible resolver, manual escalation and never an automatic resolution", () => {
  const noResolver = adminPays({
    actorId: 30,
    actorRole: "admin",
    hasEligibleResolver: false,
  });

  // The admin payer cannot resolve, but can escalate
  assert.equal(
    codeOf(checkActor("RESOLVE_DISPUTE", noResolver)),
    "SELF_RESOLUTION_NOT_ALLOWED",
  );
  const escalation = evaluateSettlementAction({
    action: "ESCALATE_DISPUTE",
    status: "DISPUTED",
    context: noResolver,
  });
  assert.equal(escalation.allowed, true);
  // Escalation keeps the settlement DISPUTED
  if (escalation.allowed) assert.equal(escalation.next, "DISPUTED");

  // Escalation is refused while an eligible resolver exists or is unknown
  assert.equal(
    codeOf(
      checkActor("ESCALATE_DISPUTE", adminPays({ hasEligibleResolver: true })),
    ),
    "ESCALATION_NOT_NEEDED",
  );
  assert.equal(
    codeOf(checkActor("ESCALATE_DISPUTE", adminPays())),
    "ESCALATION_NOT_NEEDED",
  );
  // An outsider member cannot escalate
  assert.equal(
    codeOf(
      checkActor(
        "ESCALATE_DISPUTE",
        adminPays({
          actorId: 99,
          actorRole: "member",
          hasEligibleResolver: false,
        }),
      ),
    ),
    "NOT_A_PARTY",
  );
  // Only a disputed settlement can be escalated
  assert.equal(
    codeOf(
      evaluateSettlementAction({
        action: "ESCALATE_DISPUTE",
        status: "AWAITING_CONFIRMATION",
        context: noResolver,
      }),
    ),
    "INVALID_TRANSITION",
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

test("available actions give every actor a next step", () => {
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
    ["CONFIRM_RECEIVED", "REJECT", "DISPUTE"],
  );
  assert.deepEqual(
    getAvailableActions(
      "AWAITING_CONFIRMATION",
      managerPays({ memberId: 20 }),
    ),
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
      managerPays({ actorId: 99, actorRole: "admin" }),
    ),
    ["RESOLVE_DISPUTE"],
  );
  // A manager has no resolve action on a manager's payment, and no escalation
  // while an admin can still resolve it
  assert.deepEqual(
    getAvailableActions(
      "DISPUTED",
      managerPays({ actorId: 99, actorRole: "manager" }),
    ),
    [],
  );
  // With nobody eligible, escalation becomes the next step
  assert.deepEqual(
    getAvailableActions(
      "DISPUTED",
      managerPays({
        actorId: 99,
        actorRole: "manager",
        hasEligibleResolver: false,
      }),
    ),
    ["ESCALATE_DISPUTE"],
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
