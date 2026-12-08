import assert from "node:assert/strict";
import test from "node:test";
import type { Transaction } from "sequelize";
import { notificationService } from "../src/modules/notification/notification.service.js";
import { notificationOutboxRepository } from "../src/modules/notification/notificationOutbox.repository.js";

test("transactional tenant notification enqueue errors propagate", async (t) => {
  const originalEnqueue =
    notificationOutboxRepository.enqueueActiveTenantMembers;
  const enqueueError = new Error("outbox unavailable");

  notificationOutboxRepository.enqueueActiveTenantMembers = async () => {
    throw enqueueError;
  };
  t.after(() => {
    notificationOutboxRepository.enqueueActiveTenantMembers = originalEnqueue;
  });

  await assert.rejects(
    notificationService.notifyActiveMembers({
      tenantId: 1,
      mealSessionId: 2,
      createdBy: 3,
      title: "Test",
      message: "Test",
      type: "TEST",
      transaction: {} as Transaction,
    }),
    enqueueError,
  );
});
