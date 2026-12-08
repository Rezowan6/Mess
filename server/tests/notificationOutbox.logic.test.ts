import assert from "node:assert/strict";
import test from "node:test";
import {
  getNotificationErrorMessage,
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
