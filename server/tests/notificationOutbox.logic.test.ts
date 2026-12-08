import assert from "node:assert/strict";
import test from "node:test";
import { supportsNotificationOutboxDatabase } from "../src/modules/notification/notificationOutbox.logic.js";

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
