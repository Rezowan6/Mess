import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import "./helpers/testEnv.js";
import { patch, restoreAll, statusOf } from "./helpers/patch.js";

const { default: sequelize } = await import("../src/configs/db.js");
const { settlementConfirmationService } =
  await import("../src/modules/settlementConfirmation/settlementConfirmation.service.js");
const { settlementRepository } =
  await import("../src/modules/settlement/settlement.repository.js");
const { settlementConfirmationRepository } =
  await import("../src/modules/settlementConfirmation/settlementConfirmation.repository.js");
const { auditLogService } =
  await import("../src/modules/auditLog/auditLog.service.js");
const { notificationService } =
  await import("../src/modules/notification/notification.service.js");
const { socketService } = await import("../src/socket/socket.service.js");
const { TenantMembership } =
  await import("../src/modules/tenantMembership/tenantMembership.model.js");

interface IFakeSettlement {
  id: string;
  tenantId: number;
  mealSessionId: number;
  memberId: number;
  payerId: number;
  payeeId: number;
  status: string;
  updates: Record<string, unknown>[];
  update(values: Record<string, unknown>): Promise<void>;
}

const makeSettlement = (
  overrides: Partial<IFakeSettlement> = {},
): IFakeSettlement => ({
  id: "1",
  tenantId: 1,
  mealSessionId: 1,
  memberId: 10,
  payerId: 10,
  payeeId: 20,
  status: "AWAITING_CONFIRMATION",
  updates: [],
  async update(values) {
    this.updates.push(values);
    Object.assign(this, values);
  },
  ...overrides,
});

let settlement: IFakeSettlement;
let roles: Map<number, string>;
let confirmations: Array<Record<string, unknown>>;
let notifications: Array<Record<string, unknown>>;
let audits: Array<Record<string, unknown>>;
let queue: Promise<unknown>;

beforeEach(() => {
  settlement = makeSettlement();
  roles = new Map([
    [10, "member"],
    [20, "manager"],
    [21, "manager"],
    [30, "admin"],
    [31, "admin"],
  ]);
  confirmations = [];
  notifications = [];
  audits = [];
  queue = Promise.resolve();

  // Transactions run one after another, like a row lock would force
  patch(
    sequelize,
    "transaction",
    (callback: (tx: unknown) => Promise<unknown>) => {
      const run = queue.then(async () => {
        const settlementSnapshot = { ...settlement };
        const originalUpdates = [...settlement.updates];

        const confirmationCount = confirmations.length;
        const auditCount = audits.length;
        const notificationCount = notifications.length;

        try {
          return await callback({ LOCK: { UPDATE: "UPDATE" } });
        } catch (error) {
          Object.assign(settlement, settlementSnapshot);
          settlement.updates = originalUpdates;

          confirmations.length = confirmationCount;
          audits.length = auditCount;
          notifications.length = notificationCount;

          throw error;
        }
      });

      queue = run.catch(() => undefined);
      return run;
    },
  );
  patch(settlementRepository, "findOneWithOptions", async () => settlement);
  patch(
    settlementConfirmationRepository,
    "findBySettlementAndUser",
    async (
      _settlementId: string,
      _tenantId: number,
      userId: number,
      action: string,
    ) =>
      confirmations.find(
        (row) => row.userId === userId && row.action === action,
      ) ?? null,
  );
  patch(
    settlementConfirmationRepository,
    "createConfirmation",
    async (data: Record<string, unknown>) => {
      const row = {
        ...data,
        id: String(confirmations.length + 1),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      confirmations.push(row);
      return row;
    },
  );
  patch(
    auditLogService,
    "createAuditLog",
    async (input: Record<string, unknown>) => {
      audits.push(input);
    },
  );
  patch(
    notificationService,
    "create",
    async (input: Record<string, unknown>) => {
      notifications.push(input);
    },
  );
  patch(socketService, "emitToTenantUser", () => undefined);
  patch(
    TenantMembership,
    "findOne",
    async (options: { where: { userId: number } }) => {
      const role = roles.get(options.where.userId);
      return role ? { role } : null;
    },
  );
  patch(TenantMembership, "findAll", async () =>
    [...roles.entries()]
      .filter(([, role]) => role === "admin" || role === "manager")
      .map(([userId, role]) => ({ userId, role })),
  );
});

afterEach(() => restoreAll());

const ctx = (userId: number, role: string) =>
  ({
    tenantId: 1,
    mealSessionId: 1,
    userId,
    role,
    requestId: null,
    ipAddress: null,
    userAgent: null,
  }) as never;

const expectFailure = async (promise: Promise<unknown>, status: number) => {
  await assert.rejects(promise, (error) => {
    assert.equal(statusOf(error), status);
    return true;
  });
};

const expectUntouched = (status = "AWAITING_CONFIRMATION") => {
  assert.equal(settlement.status, status);
  assert.equal(settlement.updates.length, 0);
  assert.equal(confirmations.length, 0);
  assert.equal(audits.length, 0);
};

test("member payer: the payee manager confirms", async () => {
  await settlementConfirmationService.confirmSettlementReceived(
    "1",
    ctx(20, "manager"),
    {},
  );

  assert.equal(settlement.status, "COMPLETED");
  assert.equal(confirmations[0]?.partyRole, "PAYEE");
  assert.equal(settlement.updates[0]?.resolvedBy, 20);
  assert.ok(settlement.updates[0]?.resolvedAt);
  assert.equal(audits[0]?.action, "SETTLEMENT_CONFIRMED");
});

test("admin payer: the payee manager confirms", async () => {
  settlement = makeSettlement({ payerId: 30, payeeId: 20, memberId: 20 });

  await settlementConfirmationService.confirmSettlementReceived(
    "1",
    ctx(20, "manager"),
    {},
  );

  assert.equal(settlement.status, "COMPLETED");
});

test("admin can confirm a manager's own payment even when not a party", async () => {
  settlement = makeSettlement({ payerId: 20, payeeId: 10, memberId: 20 });

  await settlementConfirmationService.confirmSettlementReceived(
    "1",
    ctx(31, "admin"),
    {},
  );

  assert.equal(settlement.status, "COMPLETED");
  // A non-party admin is recorded on the payee side
  assert.equal(confirmations[0]?.partyRole, "PAYEE");
  assert.equal(settlement.updates[0]?.resolvedBy, 31);
});

test("manager payer: the admin approval endpoint completes it and records who completed it", async () => {
  settlement = makeSettlement({ payerId: 20, payeeId: 30, memberId: 20 });

  await settlementConfirmationService.approveManagerPayment(
    "1",
    ctx(30, "admin"),
    {},
  );

  assert.equal(settlement.status, "COMPLETED");
  assert.equal(confirmations[0]?.action, "ADMIN_APPROVED");
  assert.equal(settlement.updates[0]?.resolvedBy, 30);
  assert.ok(settlement.updates[0]?.resolvedAt);
});

test("the payee member can confirm a manager payment, but an outsider cannot", async () => {
  settlement = makeSettlement({ payerId: 20, payeeId: 10, memberId: 10 });

  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(99, "member"),
      {},
    ),
    403,
  );

  await settlementConfirmationService.confirmSettlementReceived(
    "1",
    ctx(10, "member"),
    {},
  );

  assert.equal(settlement.status, "COMPLETED");
  assert.equal(confirmations[0]?.partyRole, "PAYEE");
  assert.equal(settlement.updates[0]?.resolvedBy, 10);
});

test("manager payer: a manager cannot confirm, not even their own payment", async () => {
  settlement = makeSettlement({ payerId: 20, payeeId: 21, memberId: 20 });

  // Self-confirmation
  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
    403,
  );
  // Another manager, even as the payee
  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(21, "manager"),
      {},
    ),
    403,
  );
  await expectFailure(
    settlementConfirmationService.approveManagerPayment(
      "1",
      ctx(21, "manager"),
      {},
    ),
    403,
  );
  expectUntouched();
});

test("direct API calls cannot bypass the rules", async () => {
  // The payer confirming their own payment
  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(10, "member"),
      {},
    ),
    403,
  );
  // An outsider, even a manager or an admin when the payer is not a manager
  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(21, "manager"),
      {},
    ),
    403,
  );
  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(31, "admin"),
      {},
    ),
    403,
  );
  // Admin approval does not apply to a member's payment
  await expectFailure(
    settlementConfirmationService.approveManagerPayment(
      "1",
      ctx(31, "admin"),
      {},
    ),
    403,
  );
  // A non-payer marking it paid
  settlement = makeSettlement({ status: "PENDING" });
  await expectFailure(
    settlementConfirmationService.markSettlementAsPaid(
      "1",
      ctx(20, "manager"),
      {},
    ),
    403,
  );
  expectUntouched("PENDING");
});

test("a confirmation in the wrong state is a conflict", async () => {
  settlement = makeSettlement({ status: "PENDING" });

  await expectFailure(
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
    409,
  );
  expectUntouched("PENDING");
});

test("the payer marks paid, then a payee rejection disputes it", async () => {
  settlement = makeSettlement({ status: "PENDING" });

  await settlementConfirmationService.markSettlementAsPaid(
    "1",
    ctx(10, "member"),
    {},
  );
  assert.equal(settlement.status, "AWAITING_CONFIRMATION");
  assert.equal(confirmations[0]?.partyRole, "PAYER");

  // The payer cannot reject their own payment
  await expectFailure(
    settlementConfirmationService.rejectSettlementConfirmation(
      "1",
      ctx(10, "member"),
      { reason: "no" },
    ),
    403,
  );

  await settlementConfirmationService.rejectSettlementConfirmation(
    "1",
    ctx(20, "manager"),
    { reason: "Money not received" },
  );
  assert.equal(settlement.status, "DISPUTED");
  assert.equal(settlement.updates.at(-1)?.disputedBy, 20);
});

test("a dispute needs a settlement party", async () => {
  await expectFailure(
    settlementConfirmationService.disputeSettlement("1", ctx(99, "manager"), {
      reason: "Something is wrong",
    }),
    403,
  );
  expectUntouched();
});

test("only a party-notification goes out: the actor is never notified", async () => {
  await settlementConfirmationService.confirmSettlementReceived(
    "1",
    ctx(20, "manager"),
    {},
  );

  assert.deepEqual(
    notifications.map((entry) => entry.userId),
    [10],
  );
});

test("concurrent duplicate confirmations produce exactly one transition", async () => {
  const results = await Promise.allSettled([
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
  ]);

  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const failure = results.find((r) => r.status === "rejected");
  assert.equal(statusOf((failure as PromiseRejectedResult).reason), 409);
  assert.equal(confirmations.length, 1);
  assert.equal(audits.length, 1);
  assert.equal(settlement.status, "COMPLETED");
});

test("concurrent confirm and reject cannot leave the settlement in two states", async () => {
  const results = await Promise.allSettled([
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
    settlementConfirmationService.rejectSettlementConfirmation(
      "1",
      ctx(20, "manager"),
      {
        reason: "Disagree",
      },
    ),
  ]);

  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(confirmations.length, 1);
  assert.ok(["COMPLETED", "DISPUTED"].includes(settlement.status));
});

test("concurrent payee confirm and payer dispute leave exactly one outcome", async () => {
  const results = await Promise.allSettled([
    settlementConfirmationService.confirmSettlementReceived(
      "1",
      ctx(20, "manager"),
      {},
    ),
    settlementConfirmationService.disputeSettlement("1", ctx(10, "member"), {
      reason: "I already paid",
    }),
  ]);

  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const failure = results.find((r) => r.status === "rejected");
  assert.equal(statusOf((failure as PromiseRejectedResult).reason), 409);
  assert.equal(confirmations.length, 1);
  assert.equal(audits.length, 1);
  assert.ok(["COMPLETED", "DISPUTED"].includes(settlement.status));
});

test("concurrent mark-paid and dispute by the payer never leave a broken state", async () => {
  settlement = makeSettlement({ status: "PENDING" });

  const results = await Promise.allSettled([
    settlementConfirmationService.markSettlementAsPaid(
      "1",
      ctx(10, "member"),
      {},
    ),
    settlementConfirmationService.disputeSettlement("1", ctx(10, "member"), {
      reason: "Changed my mind",
    }),
  ]);

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  // Either order is valid, but every success is fully recorded, and the
  // settlement always ends disputed
  assert.ok(succeeded >= 1);
  assert.equal(confirmations.length, succeeded);
  assert.equal(audits.length, succeeded);
  assert.equal(settlement.status, "DISPUTED");
  for (const result of results) {
    if (result.status === "rejected") {
      assert.equal(statusOf(result.reason), 409);
    }
  }
});
