import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { QueryTypes, Sequelize, type Transaction } from "sequelize";
import {
  classifyConcurrencyError,
  withConcurrencyRetry,
} from "../../src/modules/settlement/settlement.concurrency.js";

// Runs only when INTEGRATION_DB_HOST is set, so `npm run test` is unaffected.
// It creates and drops its own probe_* tables and refuses any database whose
// name does not look like a test database.
const host = process.env.INTEGRATION_DB_HOST;
const dbName = process.env.INTEGRATION_DB_NAME ?? "mess_integration";
const skip: string | false = host
  ? false
  : "Set INTEGRATION_DB_HOST to run the MySQL integration tests.";

let db: Sequelize;

const resetTables = async () => {
  await db.query("TRUNCATE TABLE probe_settlements");
  await db.query("TRUNCATE TABLE probe_counter");
  await db.query("TRUNCATE TABLE probe_rows");
};

const lockRow = (id: number, transaction: Transaction) =>
  db.query("SELECT value FROM probe_rows WHERE id = :id FOR UPDATE", {
    replacements: { id },
    type: QueryTypes.SELECT,
    transaction,
  });

const insertAttempt = (memberId: number, status: string) =>
  db.query(
    "INSERT INTO probe_settlements (tenant_id, meal_session_id, member_id, status) VALUES (1, 1, :memberId, :status)",
    { replacements: { memberId, status } },
  );

const failureKind = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return null;
  } catch (error) {
    return classifyConcurrencyError(error);
  }
};

const createGate = () => {
  let open!: () => void;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
};

before(async () => {
  if (skip) return;
  if (!/test|integration/i.test(dbName)) {
    throw new Error(`Refusing to run against database "${dbName}".`);
  }

  db = new Sequelize(
    dbName,
    process.env.INTEGRATION_DB_USER ?? "root",
    process.env.INTEGRATION_DB_PASS ?? "test",
    {
      host,
      port: Number(process.env.INTEGRATION_DB_PORT ?? 3307),
      dialect: "mysql",
      logging: false,
      pool: { max: 10 },
    },
  );
  await db.authenticate();

  await db.query("DROP TABLE IF EXISTS probe_settlements");
  await db.query("DROP TABLE IF EXISTS probe_counter");
  await db.query("DROP TABLE IF EXISTS probe_rows");

  // The Phase 2 design: one active attempt per tenant, session and member.
  // CANCELLED and EXPIRED attempts get a NULL slot, so they never block.
  await db.query(`
    CREATE TABLE probe_settlements (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      tenant_id INT UNSIGNED NOT NULL,
      meal_session_id INT UNSIGNED NOT NULL,
      member_id INT UNSIGNED NOT NULL,
      status ENUM('PENDING','PAID','AWAITING_CONFIRMATION','COMPLETED','CANCELLED','DISPUTED','EXPIRED') NOT NULL,
      active_slot TINYINT GENERATED ALWAYS AS (IF(status IN ('CANCELLED','EXPIRED'), NULL, 1)) VIRTUAL,
      UNIQUE KEY uq_probe_active (tenant_id, meal_session_id, member_id, active_slot)
    ) ENGINE=InnoDB
  `);
  await db.query(
    "CREATE TABLE probe_counter (id INT PRIMARY KEY, value INT NOT NULL) ENGINE=InnoDB",
  );
  await db.query(
    "CREATE TABLE probe_rows (id INT PRIMARY KEY, value INT NOT NULL) ENGINE=InnoDB",
  );
});

after(async () => {
  if (skip) return;
  await db.query("DROP TABLE IF EXISTS probe_settlements");
  await db.query("DROP TABLE IF EXISTS probe_counter");
  await db.query("DROP TABLE IF EXISTS probe_rows");
  await db.close();
});

test(
  "SELECT FOR UPDATE serializes concurrent read-modify-write",
  { skip },
  async () => {
    await resetTables();
    await db.query("INSERT INTO probe_counter (id, value) VALUES (1, 0)");

    await Promise.all(
      Array.from({ length: 20 }, () =>
        db.transaction(async (transaction) => {
          const rows = await db.query<{ value: number }>(
            "SELECT value FROM probe_counter WHERE id = 1 FOR UPDATE",
            { type: QueryTypes.SELECT, transaction },
          );
          await db.query(
            "UPDATE probe_counter SET value = :next WHERE id = 1",
            {
              replacements: { next: (rows[0]?.value ?? 0) + 1 },
              transaction,
            },
          );
        }),
      ),
    );

    const [final] = await db.query<{ value: number }>(
      "SELECT value FROM probe_counter WHERE id = 1",
      { type: QueryTypes.SELECT },
    );
    assert.equal(final?.value, 20);
  },
);

test(
  "active_slot allows one active attempt per member and session",
  { skip },
  async () => {
    await resetTables();

    await insertAttempt(1, "PENDING");
    // A second active attempt for the same member is rejected
    assert.equal(await failureKind(insertAttempt(1, "PENDING")), "DUPLICATE");
    assert.equal(
      await failureKind(insertAttempt(1, "AWAITING_CONFIRMATION")),
      "DUPLICATE",
    );
    // Another member is unaffected
    assert.equal(await failureKind(insertAttempt(2, "PENDING")), null);

    // Cancelled attempts never block, and several can exist
    await db.query(
      "UPDATE probe_settlements SET status = 'CANCELLED' WHERE member_id = 1",
    );
    assert.equal(await failureKind(insertAttempt(1, "PENDING")), null);
    assert.equal(await failureKind(insertAttempt(1, "CANCELLED")), null);
    assert.equal(await failureKind(insertAttempt(1, "CANCELLED")), null);

    const [active] = await db.query<{ total: number }>(
      "SELECT COUNT(*) AS total FROM probe_settlements WHERE member_id = 1 AND active_slot = 1",
      { type: QueryTypes.SELECT },
    );
    assert.equal(Number(active?.total), 1);

    // A disputed attempt still blocks until it is resolved or cancelled
    await insertAttempt(3, "DISPUTED");
    assert.equal(await failureKind(insertAttempt(3, "PENDING")), "DUPLICATE");
    // A completed attempt blocks a second collection of the same dues
    await insertAttempt(4, "COMPLETED");
    assert.equal(await failureKind(insertAttempt(4, "PENDING")), "DUPLICATE");
  },
);

test(
  "parallel creates produce exactly one active attempt",
  { skip },
  async () => {
    await resetTables();

    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () =>
        withConcurrencyRetry(() => insertAttempt(5, "PENDING"), {
          maxAttempts: 5,
          baseDelayMs: 5,
        }),
      ),
    );

    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    for (const result of results) {
      if (result.status === "rejected") {
        assert.equal(classifyConcurrencyError(result.reason), "DUPLICATE");
      }
    }
  },
);

test(
  "a real deadlock is classified and retried until both transactions succeed",
  { skip },
  async () => {
    await resetTables();
    await db.query("INSERT INTO probe_rows (id, value) VALUES (1, 0), (2, 0)");

    const gate = createGate();
    let arrived = 0;
    const attempts = { a: 0, b: 0 };

    // Each transaction locks its first row and waits until the other has too,
    // then asks for the other's row: a guaranteed deadlock on the first attempt
    const run = (key: "a" | "b", first: number, second: number) =>
      withConcurrencyRetry(
        () =>
          db.transaction(async (transaction) => {
            attempts[key] += 1;
            await lockRow(first, transaction);
            if (attempts[key] === 1) {
              arrived += 1;
              if (arrived === 2) gate.open();
              await gate.promise;
            }
            await lockRow(second, transaction);
            await db.query(
              "UPDATE probe_rows SET value = value + 1 WHERE id IN (1, 2)",
              { transaction },
            );
          }),
        { baseDelayMs: 5 },
      );

    await Promise.all([run("a", 1, 2), run("b", 2, 1)]);

    const rows = await db.query<{ value: number }>(
      "SELECT value FROM probe_rows ORDER BY id",
      { type: QueryTypes.SELECT },
    );
    assert.deepEqual(
      rows.map((row) => Number(row.value)),
      [2, 2],
    );
    assert.ok(
      attempts.a + attempts.b >= 3,
      "one transaction should have been retried after a deadlock",
    );
  },
);

test(
  "a real lock wait timeout is classified and not retried",
  { skip },
  async () => {
    await resetTables();
    await db.query("INSERT INTO probe_rows (id, value) VALUES (1, 0)");

    const holder = await db.transaction();
    try {
      await lockRow(1, holder);

      let caught: unknown;
      await db.transaction(async (transaction) => {
        await db.query("SET SESSION innodb_lock_wait_timeout = 1", {
          transaction,
        });
        try {
          await lockRow(1, transaction);
        } catch (error) {
          caught = error;
        } finally {
          await db.query("SET SESSION innodb_lock_wait_timeout = 50", {
            transaction,
          });
        }
      });

      assert.equal(classifyConcurrencyError(caught), "LOCK_TIMEOUT");
    } finally {
      await holder.rollback();
    }
  },
);
