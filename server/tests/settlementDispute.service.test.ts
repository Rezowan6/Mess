import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import "./helpers/testEnv.js";
import { patch, restoreAll, statusOf } from "./helpers/patch.js";

const { default: sequelize } = await import("../src/configs/db.js");
const { settlementService } =
  await import("../src/modules/settlement/settlement.service.js");
const { settlementRepository } =
  await import("../src/modules/settlement/settlement.repository.js");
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

const makeDisputed = (
  overrides: Partial<IFakeSettlement> = {},
): IFakeSettlement => ({
  id: "1",
  tenantId: 1,
  mealSessionId: 1,
  memberId: 10,
  payerId: 10,
  payeeId: 20,
  status: "DISPUTED",
  updates: [],
  async update(values) {
    this.updates.push(values);
    Object.assign(this, values);
  },
  ...overrides,
});

let settlement: IFakeSettlement;
let roles: Map<number, string>;
let audits: Array<Record<string, unknown>>;
let notifications: Array<Record<string, unknown>>;
let queue: Promise<unknown>;

beforeEach(() => {
  settlement = makeDisputed();
  roles = new Map([
    [10, "member"],
    [20, "manager"],
    [21, "manager"],
    [30, "admin"],
    [31, "admin"],
  ]);
  audits = [];
  notifications = [];
  queue = Promise.resolve();

  patch(
    sequelize,
    "transaction",
    (callback: (tx: unknown) => Promise<unknown>) => {
      const run = queue.then(() => callback({ LOCK: { UPDATE: "UPDATE" } }));
      queue = run.catch(() => undefined);
      return run;
    },
  );
  patch(
    settlementRepository,
    "findSettlementByIdForUpdate",
    async () => settlement,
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
    session: { id: 1, tenantId: 1, month: 12, year: 2026 },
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

const expectNotResolved = () => {
  assert.equal(settlement.status, "DISPUTED");
  assert.equal(settlement.updates.length, 0);
  assert.equal(audits.length, 0);
};

const completed = {
  outcome: "VERIFIED_COMPLETED",
  reason: "Checked the transfer",
  reference: "TX-1",
} as const;

test("manager payer: only an admin resolves the dispute", async () => {
  settlement = makeDisputed({ payerId: 20, payeeId: 30, memberId: 20 });

  // A manager, even another one, and the paying manager
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(21, "manager"),
    ),
    403,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(20, "manager"),
    ),
    403,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(10, "member"),
    ),
    403,
  );
  expectNotResolved();

  await settlementService.resolveSettlementDispute(
    "1",
    completed,
    ctx(31, "admin"),
  );

  assert.equal(settlement.status, "COMPLETED");
  assert.equal(settlement.updates[0]?.resolutionType, "VERIFIED_COMPLETED");
  assert.equal(settlement.updates[0]?.resolutionReference, "TX-1");
  assert.equal(settlement.updates[0]?.resolvedBy, 31);
  assert.equal(audits[0]?.action, "SETTLEMENT_DISPUTE_RESOLVED");
});

test("manager payee: existing RBAC applies, a manager or an admin resolves", async () => {
  // Member 10 pays manager 20
  await settlementService.resolveSettlementDispute(
    "1",
    { outcome: "CANCELLED_NO_PAYMENT", reason: "Nothing was sent" },
    ctx(20, "manager"),
  );
  assert.equal(settlement.status, "CANCELLED");
  assert.equal(settlement.updates[0]?.cancelledBy, 20);
  assert.equal(settlement.updates[0]?.resolutionType, "CANCELLED_NO_PAYMENT");

  settlement = makeDisputed();
  await settlementService.resolveSettlementDispute(
    "1",
    { outcome: "REFUNDED_OR_REVERSED", reason: "Sent back", reference: "RF-9" },
    ctx(30, "admin"),
  );
  assert.equal(settlement.status, "CANCELLED");
  settlement = makeDisputed();
  audits.length = 0;
  notifications.length = 0;

  // The paying member cannot resolve their own dispute
  settlement = makeDisputed();
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(10, "member"),
    ),
    403,
  );
  expectNotResolved();
});

test("admin payer: another manager resolves, the same admin and other admins cannot", async () => {
  settlement = makeDisputed({ payerId: 30, payeeId: 20, memberId: 20 });

  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(30, "admin"),
    ),
    403,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(31, "admin"),
    ),
    403,
  );
  expectNotResolved();

  await settlementService.resolveSettlementDispute(
    "1",
    completed,
    ctx(21, "manager"),
  );

  assert.equal(settlement.status, "COMPLETED");
  assert.equal(settlement.updates[0]?.resolvedBy, 21);
});

test("a reference is required when money moved", async () => {
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      { outcome: "VERIFIED_COMPLETED", reason: "Checked" },
      ctx(20, "manager"),
    ),
    400,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      { outcome: "REFUNDED_OR_REVERSED", reason: "Sent back" },
      ctx(20, "manager"),
    ),
    400,
  );
  expectNotResolved();
});

test("only a disputed settlement can be resolved, and authority is checked first", async () => {
  settlement = makeDisputed({ status: "COMPLETED" });

  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(10, "member"),
    ),
    403,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(20, "manager"),
    ),
    409,
  );
  assert.equal(settlement.updates.length, 0);
});

test("no eligible resolver: the dispute is escalated and never resolved automatically", async () => {
  // Admin 30 paid, and the tenant has no manager
  roles = new Map([
    [10, "member"],
    [30, "admin"],
    [31, "admin"],
  ]);
  settlement = makeDisputed({ payerId: 30, payeeId: 10, memberId: 10 });

  // Nobody can resolve it
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(30, "admin"),
    ),
    403,
  );
  await expectFailure(
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(31, "admin"),
    ),
    403,
  );

  await settlementService.escalateSettlementDispute(
    "1",
    "No manager can resolve this",
    ctx(30, "admin"),
  );

  // Still disputed, nothing resolved, but it is recorded and people are told
  assert.equal(settlement.status, "DISPUTED");
  assert.equal(settlement.updates.length, 0);
  assert.equal(audits.length, 1);
  assert.equal(audits[0]?.action, "SETTLEMENT_DISPUTE_ESCALATED");
  assert.deepEqual(notifications.map((entry) => entry.userId).sort(), [10, 31]);
});

test("escalation is refused while a resolver exists, for outsiders and for other states", async () => {
  // A manager exists for an admin payer
  settlement = makeDisputed({ payerId: 30, payeeId: 10, memberId: 10 });
  await expectFailure(
    settlementService.escalateSettlementDispute(
      "1",
      "Please help",
      ctx(30, "admin"),
    ),
    409,
  );

  // An outsider member
  roles = new Map([
    [10, "member"],
    [30, "admin"],
  ]);
  await expectFailure(
    settlementService.escalateSettlementDispute(
      "1",
      "Please help",
      ctx(99, "member"),
    ),
    403,
  );

  // Not disputed
  settlement = makeDisputed({
    payerId: 30,
    payeeId: 10,
    status: "AWAITING_CONFIRMATION",
  });
  await expectFailure(
    settlementService.escalateSettlementDispute(
      "1",
      "Please help",
      ctx(30, "admin"),
    ),
    409,
  );
  assert.equal(audits.length, 0);
});

test("concurrent resolutions produce exactly one resolution", async () => {
  settlement = makeDisputed({ payerId: 20, payeeId: 30, memberId: 20 });

  const results = await Promise.allSettled([
    settlementService.resolveSettlementDispute(
      "1",
      completed,
      ctx(30, "admin"),
    ),
    settlementService.resolveSettlementDispute(
      "1",
      { outcome: "CANCELLED_NO_PAYMENT", reason: "No payment" },
      ctx(31, "admin"),
    ),
  ]);

  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const failure = results.find((r) => r.status === "rejected");
  assert.equal(statusOf((failure as PromiseRejectedResult).reason), 409);
  assert.equal(settlement.updates.length, 1);
  assert.equal(audits.length, 1);
});
