import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyConcurrencyError,
  describeConcurrencyError,
  withConcurrencyRetry,
} from "../src/modules/settlement/settlement.concurrency.js";

const deadlock = () =>
  Object.assign(new Error("Deadlock found"), {
    name: "SequelizeDatabaseError",
    parent: { code: "ER_LOCK_DEADLOCK", errno: 1213 },
  });
const lockTimeout = () =>
  Object.assign(new Error("Lock wait timeout"), {
    name: "SequelizeDatabaseError",
    original: { code: "ER_LOCK_WAIT_TIMEOUT", errno: 1205 },
  });
const duplicate = () =>
  Object.assign(new Error("Duplicate entry"), {
    name: "SequelizeUniqueConstraintError",
  });

const noSleep = async () => undefined;

test("database errors are classified by their MySQL code", () => {
  assert.equal(classifyConcurrencyError(deadlock()), "DEADLOCK");
  assert.equal(classifyConcurrencyError(lockTimeout()), "LOCK_TIMEOUT");
  assert.equal(classifyConcurrencyError(duplicate()), "DUPLICATE");
  assert.equal(
    classifyConcurrencyError(Object.assign(new Error("x"), { errno: 1213 })),
    "DEADLOCK",
  );
  assert.equal(classifyConcurrencyError(new Error("boom")), null);
  assert.equal(classifyConcurrencyError("text"), null);
  assert.equal(classifyConcurrencyError(null), null);
});

test("concurrency errors map to a controlled response and never leak details", () => {
  assert.equal(describeConcurrencyError(deadlock())?.status, 503);
  assert.equal(describeConcurrencyError(lockTimeout())?.status, 503);
  assert.equal(describeConcurrencyError(duplicate())?.status, 409);
  assert.equal(describeConcurrencyError(new Error("boom")), null);
  assert.doesNotMatch(
    describeConcurrencyError(deadlock())?.message ?? "",
    /deadlock|sql|mysql/i,
  );
});

test("a deadlock is retried until the operation succeeds", async () => {
  let calls = 0;
  const result = await withConcurrencyRetry(
    async () => {
      calls += 1;
      if (calls < 3) throw deadlock();
      return "done";
    },
    { sleep: noSleep },
  );

  assert.equal(result, "done");
  assert.equal(calls, 3);
});

test("retries are bounded and the last deadlock is rethrown", async () => {
  let calls = 0;
  await assert.rejects(
    withConcurrencyRetry(
      async () => {
        calls += 1;
        throw deadlock();
      },
      { maxAttempts: 3, sleep: noSleep },
    ),
    (error) => classifyConcurrencyError(error) === "DEADLOCK",
  );
  assert.equal(calls, 3);
});

test("lock timeouts, duplicates and other errors are not retried", async () => {
  for (const make of [lockTimeout, duplicate, () => new Error("boom")]) {
    let calls = 0;
    await assert.rejects(
      withConcurrencyRetry(
        async () => {
          calls += 1;
          throw make();
        },
        { sleep: noSleep },
      ),
    );
    assert.equal(calls, 1);
  }
});

test("retry delay grows exponentially with jitter and success needs no wait", async () => {
  const delays: number[] = [];
  let calls = 0;

  await withConcurrencyRetry(
    async () => {
      calls += 1;
      if (calls < 3) throw deadlock();
      return calls;
    },
    {
      baseDelayMs: 10,
      random: () => 0,
      sleep: async (milliseconds) => {
        delays.push(milliseconds);
      },
    },
  );
  assert.deepEqual(delays, [10, 20]);

  const untouched: number[] = [];
  await withConcurrencyRetry(async () => "ok", {
    sleep: async (milliseconds) => {
      untouched.push(milliseconds);
    },
  });
  assert.deepEqual(untouched, []);
});
