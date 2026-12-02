import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import "./helpers/testEnv.js";
import { patch, restoreAll, statusOf } from "./helpers/patch.js";

const { default: sequelize } = await import("../src/configs/db.js");
const { runSettlementTransaction } =
  await import("../src/modules/settlement/settlement.transaction.js");

const deadlock = () =>
  Object.assign(new Error("Deadlock found"), {
    parent: { code: "ER_LOCK_DEADLOCK", errno: 1213 },
  });

afterEach(() => restoreAll());

test("a deadlock is retried and the callback result is returned", async () => {
  let calls = 0;
  patch(
    sequelize,
    "transaction",
    async (callback: (tx: unknown) => Promise<unknown>) => {
      calls += 1;
      if (calls < 3) throw deadlock();
      return callback({});
    },
  );

  const result = await runSettlementTransaction(async () => "ok");

  assert.equal(result, "ok");
  assert.equal(calls, 3);
});

test("a deadlock that never clears becomes a controlled 503", async () => {
  let calls = 0;
  patch(sequelize, "transaction", async () => {
    calls += 1;
    throw deadlock();
  });

  await assert.rejects(
    runSettlementTransaction(async () => "ok"),
    (error) => {
      assert.equal(statusOf(error), 503);
      assert.doesNotMatch((error as Error).message, /deadlock|sql/i);
      return true;
    },
  );
  assert.equal(calls, 3);
});

test("a lock wait timeout is a 503 without a retry", async () => {
  let calls = 0;
  patch(sequelize, "transaction", async () => {
    calls += 1;
    throw Object.assign(new Error("Lock wait timeout"), {
      parent: { code: "ER_LOCK_WAIT_TIMEOUT", errno: 1205 },
    });
  });

  await assert.rejects(
    runSettlementTransaction(async () => "ok"),
    (error) => {
      assert.equal(statusOf(error), 503);
      return true;
    },
  );
  assert.equal(calls, 1);
});

test("duplicate-key and ordinary errors reach the caller untouched", async () => {
  const duplicate = Object.assign(new Error("Duplicate entry"), {
    name: "SequelizeUniqueConstraintError",
  });
  patch(sequelize, "transaction", async () => {
    throw duplicate;
  });
  await assert.rejects(
    runSettlementTransaction(async () => "ok"),
    (error) => {
      assert.equal(error, duplicate);
      return true;
    },
  );
  restoreAll();

  const boom = new Error("boom");
  patch(sequelize, "transaction", async () => {
    throw boom;
  });
  await assert.rejects(
    runSettlementTransaction(async () => "ok"),
    (error) => {
      assert.equal(error, boom);
      return true;
    },
  );
});
