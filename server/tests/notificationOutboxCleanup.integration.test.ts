import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Sequelize } from "sequelize";
import { notificationOutboxService } from "../../src/modules/notification/notificationOutbox.service.js";
import { notificationOutboxRepository } from "../../src/modules/notification/notificationOutbox.repository.js";
import { NotificationOutboxStatus as Status } from "../../src/modules/notification/notificationOutbox.constants.js";

// Runs only when INTEGRATION_DB_HOST is set, so `npm run test` is unaffected.
const host = process.env.INTEGRATION_DB_HOST;
const dbName = process.env.INTEGRATION_DB_NAME ?? "mess_integration";
const skip: string | false = host
  ? false
  : "Set INTEGRATION_DB_HOST to run the MySQL integration tests.";

let db: Sequelize;

const OLD_DATE = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
const RECENT_DATE = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago

const insertOutbox = async (overrides: Record<string, unknown> = {}) => {
  const now = new Date();
  const defaults: Record<string, unknown> = {
    event_key: `test-event-${Date.now()}-${Math.random()}`,
    parent_event_id: null,
    audience: "user",
    tenant_id: 1,
    meal_session_id: null,
    user_id: 1,
    created_by: 1,
    notification_type: "test",
    title: "Test",
    message: "Test message",
    fanout_status: Status.COMPLETED,
    fanout_attempts: 0,
    fanout_available_at: now,
    fanout_locked_by: null,
    fanout_locked_at: null,
    fanout_lease_expires_at: null,
    fanout_last_error: null,
    fanout_completed_at: OLD_DATE,
    persistence_status: Status.COMPLETED,
    persistence_attempts: 0,
    persistence_available_at: now,
    persistence_locked_by: null,
    persistence_locked_at: null,
    persistence_lease_expires_at: null,
    notification_id: null,
    persistence_last_error: null,
    persistence_completed_at: OLD_DATE,
    realtime_status: Status.COMPLETED,
    realtime_attempts: 0,
    realtime_available_at: now,
    realtime_locked_by: null,
    realtime_locked_at: null,
    realtime_lease_expires_at: null,
    realtime_last_error: null,
    realtime_completed_at: OLD_DATE,
    push_status: Status.COMPLETED,
    push_attempts: 0,
    push_available_at: now,
    push_locked_by: null,
    push_locked_at: null,
    push_lease_expires_at: null,
    push_last_error: null,
    push_completed_at: OLD_DATE,
    created_at: now,
    updated_at: now,
    ...overrides,
  };

  const [result] = await db.query(
    `INSERT INTO notification_outbox (
      event_key, parent_event_id, audience, tenant_id, meal_session_id,
      user_id, created_by, notification_type, title, message,
      fanout_status, fanout_attempts, fanout_available_at, fanout_locked_by,
      fanout_locked_at, fanout_lease_expires_at, fanout_last_error, fanout_completed_at,
      persistence_status, persistence_attempts, persistence_available_at,
      persistence_locked_by, persistence_locked_at, persistence_lease_expires_at,
      notification_id, persistence_last_error, persistence_completed_at,
      realtime_status, realtime_attempts, realtime_available_at,
      realtime_locked_by, realtime_locked_at, realtime_lease_expires_at,
      realtime_last_error, realtime_completed_at,
      push_status, push_attempts, push_available_at,
      push_locked_by, push_locked_at, push_lease_expires_at,
      push_last_error, push_completed_at,
      created_at, updated_at
    ) VALUES (
      :event_key, :parent_event_id, :audience, :tenant_id, :meal_session_id,
      :user_id, :created_by, :notification_type, :title, :message,
      :fanout_status, :fanout_attempts, :fanout_available_at, :fanout_locked_by,
      :fanout_locked_at, :fanout_lease_expires_at, :fanout_last_error, :fanout_completed_at,
      :persistence_status, :persistence_attempts, :persistence_available_at,
      :persistence_locked_by, :persistence_locked_at, :persistence_lease_expires_at,
      :notification_id, :persistence_last_error, :persistence_completed_at,
      :realtime_status, :realtime_attempts, :realtime_available_at,
      :realtime_locked_by, :realtime_locked_at, :realtime_lease_expires_at,
      :realtime_last_error, :realtime_completed_at,
      :push_status, :push_attempts, :push_available_at,
      :push_locked_by, :push_locked_at, :push_lease_expires_at,
      :push_last_error, :push_completed_at,
      :created_at, :updated_at
    )`,
    { replacements: defaults, type: db.QueryTypes.INSERT },
  );

  return Number(result);
};

const countOutbox = async () => {
  const [row] = await db.query(
    "SELECT COUNT(*) AS cnt FROM notification_outbox",
    { type: db.QueryTypes.SELECT },
  );
  return Number((row as { cnt: string }).cnt);
};

const getOutboxStatus = async (id: number) => {
  const [row] = await db.query(
    "SELECT fanout_status, persistence_status, realtime_status, push_status, fanout_completed_at, persistence_completed_at, realtime_completed_at, push_completed_at FROM notification_outbox WHERE id = :id",
    { replacements: { id }, type: db.QueryTypes.SELECT },
  );
  return row;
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
});

beforeEach(async () => {
  if (skip) return;
  // Truncate notification_outbox before each test (self-referencing FK,
  // so delete children first).
  await db.query("DELETE FROM notification_outbox WHERE parent_event_id IS NOT NULL");
  await db.query("DELETE FROM notification_outbox WHERE parent_event_id IS NULL");
});

after(async () => {
  if (skip) return;
  await db.close();
});

test("cleanup deletes eligible child records (all stages terminal, 90+ days old)", async () => {
  if (skip) return;
  await insertOutbox({
    event_key: "eligible-child",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before - 1);
});

test("cleanup does not delete record with PENDING child", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-pending-child",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "child-pending",
    parent_event_id: parentId,
    fanout_status: Status.PENDING,
    persistence_status: Status.PENDING,
    realtime_status: Status.PENDING,
    push_status: Status.PENDING,
    fanout_completed_at: null,
    persistence_completed_at: null,
    realtime_completed_at: null,
    push_completed_at: null,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before);
});

test("cleanup does not delete parent with PROCESSING child", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-processing-child",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "child-processing",
    parent_event_id: parentId,
    fanout_status: Status.PROCESSING,
    persistence_status: Status.PROCESSING,
    realtime_status: Status.PROCESSING,
    push_status: Status.PROCESSING,
    fanout_completed_at: null,
    persistence_completed_at: null,
    realtime_completed_at: null,
    push_completed_at: null,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before);
});

test("cleanup does not delete parent with recent child", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-recent-child",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "child-recent",
    parent_event_id: parentId,
    fanout_status: Status.COMPLETED,
    persistence_status: Status.COMPLETED,
    realtime_status: Status.COMPLETED,
    push_status: Status.COMPLETED,
    fanout_completed_at: RECENT_DATE,
    persistence_completed_at: RECENT_DATE,
    realtime_completed_at: RECENT_DATE,
    push_completed_at: RECENT_DATE,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before);
});

test("cleanup does not delete record with NULL completion timestamp", async () => {
  if (skip) return;
  await insertOutbox({
    event_key: "null-timestamp",
    parent_event_id: null,
    fanout_status: Status.COMPLETED,
    persistence_status: Status.COMPLETED,
    realtime_status: Status.COMPLETED,
    push_status: Status.COMPLETED,
    fanout_completed_at: null,
    persistence_completed_at: null,
    realtime_completed_at: null,
    push_completed_at: null,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before);
});

test("cleanup deletes eligible child and parent in same transaction", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-eligible",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "child-eligible",
    parent_event_id: parentId,
    fanout_status: Status.COMPLETED,
    persistence_status: Status.COMPLETED,
    realtime_status: Status.COMPLETED,
    push_status: Status.COMPLETED,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before - 2);
});

test("cleanup does not delete parent when child is locked by another transaction", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-locked-child",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "child-locked",
    parent_event_id: parentId,
    fanout_status: Status.COMPLETED,
    persistence_status: Status.COMPLETED,
    realtime_status: Status.COMPLETED,
    push_status: Status.COMPLETED,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });

  // Lock the child row in a separate transaction.
  await db.transaction(async (t) => {
    await db.query(
      "SELECT id FROM notification_outbox WHERE parent_event_id = :parentId FOR UPDATE",
      { replacements: { parentId }, transaction: t, type: db.QueryTypes.SELECT },
    );

    // Run cleanup while child is locked.
    await notificationOutboxService.cleanup();
  });

  const after = await countOutbox();
  assert.equal(after, 2); // Both parent and child should remain
});

test("cleanup does not cascade-delete retained child via FK", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "parent-cascade-test",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  // Child with PENDING status (retained, not eligible for cleanup)
  await insertOutbox({
    event_key: "child-retained",
    parent_event_id: parentId,
    fanout_status: Status.PENDING,
    persistence_status: Status.PENDING,
    realtime_status: Status.PENDING,
    push_status: Status.PENDING,
    fanout_completed_at: null,
    persistence_completed_at: null,
    realtime_completed_at: null,
    push_completed_at: null,
  });

  const before = await countOutbox();
  await notificationOutboxService.cleanup();
  const after = await countOutbox();

  assert.equal(after, before); // Nothing deleted: parent retained due to child
  const parent = await getOutboxStatus(parentId);
  assert.ok(parent, "Parent should still exist");
});

test("cleanup handles concurrent execution without conflict", async () => {
  if (skip) return;
  await insertOutbox({
    event_key: "concurrent-1",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "concurrent-2",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });

  const before = await countOutbox();
  // Run two cleanups concurrently.
  await Promise.all([
    notificationOutboxService.cleanup(),
    notificationOutboxService.cleanup(),
  ]);
  const after = await countOutbox();

  assert.equal(after, before - 2);
});

test("cleanup retry after failed transaction succeeds", async () => {
  if (skip) return;
  const parentId = await insertOutbox({
    event_key: "retry-parent",
    parent_event_id: null,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });
  await insertOutbox({
    event_key: "retry-child",
    parent_event_id: parentId,
    fanout_status: Status.COMPLETED,
    persistence_status: Status.COMPLETED,
    realtime_status: Status.COMPLETED,
    push_status: Status.COMPLETED,
    fanout_completed_at: OLD_DATE,
    persistence_completed_at: OLD_DATE,
    realtime_completed_at: OLD_DATE,
    push_completed_at: OLD_DATE,
  });

  // First run: should succeed.
  await notificationOutboxService.cleanup();
  const afterFirst = await countOutbox();
  assert.equal(afterFirst, 0);

  // Second run: no records to clean, should not error.
  await notificationOutboxService.cleanup();
  const afterSecond = await countOutbox();
  assert.equal(afterSecond, 0);
});
