import assert from "node:assert/strict";
import test from "node:test";
import {
  getNotificationErrorMessage,
  runWithConcurrency,
  supportsNotificationOutboxDatabase,
} from "../src/modules/notification/notificationOutbox.logic.js";

test("notification outbox supports the required MySQL and MariaDB versions", () => {
  assert.equal(supportsNotificationOutboxDatabase("8.0.36 MySQL"), true);
  assert.equal(
    supportsNotificationOutboxDatabase("5.5.5-10.6.18-MariaDB"),
    true,
  );
  assert.equal(supportsNotificationOutboxDatabase("10.5.23-MariaDB"), false);
  assert.equal(supportsNotificationOutboxDatabase("5.7.44 MySQL"), false);
  assert.equal(supportsNotificationOutboxDatabase("unknown"), false);
});

test("notification outbox errors retain a useful non-empty message", () => {
  assert.equal(
    getNotificationErrorMessage(new Error(" database unavailable ")),
    "database unavailable",
  );
  assert.equal(
    getNotificationErrorMessage(new Error()),
    "Error with an empty message",
  );
  assert.equal(
    getNotificationErrorMessage("  worker failure  "),
    "worker failure",
  );
  assert.equal(
    getNotificationErrorMessage({ code: "E_DB" }),
    "Unknown notification worker error",
  );
});

test("notification outbox runs tasks within the concurrency limit", async () => {
  let activeTasks = 0;
  let maximumActiveTasks = 0;

  await runWithConcurrency([1, 2, 3, 4, 5], 2, async () => {
    activeTasks += 1;
    maximumActiveTasks = Math.max(maximumActiveTasks, activeTasks);
    await new Promise((resolve) => setTimeout(resolve, 5));
    activeTasks -= 1;
  });

  assert.equal(maximumActiveTasks, 2);
  assert.equal(activeTasks, 0);
});

test("notification outbox awaits all tasks in a batch before reporting failure", async () => {
  let activeTasks = 0;

  await assert.rejects(
    runWithConcurrency([1, 2], 2, async (value) => {
      activeTasks += 1;
      await new Promise((resolve) => setTimeout(resolve, 5));
      activeTasks -= 1;
      if (value === 1) throw new Error("push failed");
    }),
    AggregateError,
  );

  assert.equal(activeTasks, 0);
});
