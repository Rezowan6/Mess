import assert from "node:assert/strict";
import test from "node:test";
import {
  NotificationOutboxStatus as Status,
} from "../src/modules/notification/notificationOutbox.constants.js";
import { NotificationOutbox } from "../src/modules/notification/notificationOutbox.model.js";
import { notificationOutboxService } from "../src/modules/notification/notificationOutbox.service.js";

const OLD_DATE = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
const RECENT_DATE = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago

function makeOutbox(overrides: Partial<NotificationOutbox> = {}): NotificationOutbox {
  return {
    id: 1,
    eventKey: "test-event",
    parentEventId: null,
    audience: "user",
    tenantId: 1,
    mealSessionId: null,
    userId: 1,
    createdBy: 1,
    notificationType: "test",
    title: "Test",
    message: "Test message",
    fanoutCursorMembershipId: null,
    fanoutStatus: Status.COMPLETED,
    fanoutAttempts: 0,
    fanoutAvailableAt: new Date(),
    fanoutLockedBy: null,
    fanoutLockedAt: null,
    fanoutLeaseExpiresAt: null,
    fanoutLastError: null,
    fanoutCompletedAt: OLD_DATE,
    persistenceStatus: Status.COMPLETED,
    persistenceAttempts: 0,
    persistenceAvailableAt: new Date(),
    persistenceLockedBy: null,
    persistenceLockedAt: null,
    persistenceLeaseExpiresAt: null,
    notificationId: null,
    persistenceLastError: null,
    persistenceCompletedAt: OLD_DATE,
    realtimeStatus: Status.COMPLETED,
    realtimeAttempts: 0,
    realtimeAvailableAt: new Date(),
    realtimeLockedBy: null,
    realtimeLockedAt: null,
    realtimeLeaseExpiresAt: null,
    realtimeLastError: null,
    realtimeCompletedAt: OLD_DATE,
    pushStatus: Status.COMPLETED,
    pushAttempts: 0,
    pushAvailableAt: new Date(),
    pushLockedBy: null,
    pushLockedAt: null,
    pushLeaseExpiresAt: null,
    pushLastError: null,
    pushCompletedAt: OLD_DATE,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as NotificationOutbox;
}

test("isEligibleForCleanup: all stages terminal and 90+ days old → eligible", () => {
  const event = makeOutbox();
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), true);
});

test("isEligibleForCleanup: any stage PENDING → ineligible", () => {
  const event = makeOutbox({ fanoutStatus: Status.PENDING });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), false);
});

test("isEligibleForCleanup: any stage PROCESSING → ineligible", () => {
  const event = makeOutbox({ persistenceStatus: Status.PROCESSING });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), false);
});

test("isEligibleForCleanup: terminal status but NULL completion timestamp → ineligible", () => {
  const event = makeOutbox({ fanoutCompletedAt: null });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), false);
});

test("isEligibleForCleanup: multiple NULL completion timestamps → ineligible", () => {
  const event = makeOutbox({
    fanoutCompletedAt: null,
    persistenceCompletedAt: null,
    realtimeCompletedAt: null,
    pushCompletedAt: null,
  });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), false);
});

test("isEligibleForCleanup: all terminal but recent (within retention) → ineligible", () => {
  const event = makeOutbox({ fanoutCompletedAt: RECENT_DATE });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), false);
});

test("isEligibleForCleanup: FAILED is terminal → eligible if old enough", () => {
  const event = makeOutbox({ fanoutStatus: Status.FAILED });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), true);
});

test("isEligibleForCleanup: SKIPPED is terminal → eligible if old enough", () => {
  const event = makeOutbox({ pushStatus: Status.SKIPPED });
  assert.equal(notificationOutboxService.isEligibleForCleanup(event), true);
});

test("getLatestCompletionAt: any NULL timestamp → null", () => {
  const event = makeOutbox({ persistenceCompletedAt: null });
  assert.equal(notificationOutboxService.getLatestCompletionAt(event), null);
});

test("getLatestCompletionAt: all timestamps present → latest date", () => {
  const event = makeOutbox({
    fanoutCompletedAt: OLD_DATE,
    persistenceCompletedAt: RECENT_DATE,
    realtimeCompletedAt: OLD_DATE,
    pushCompletedAt: OLD_DATE,
  });
  const latest = notificationOutboxService.getLatestCompletionAt(event);
  assert.equal(latest?.getTime(), RECENT_DATE.getTime());
});

test("getLatestCompletionAt: all NULL → null", () => {
  const event = makeOutbox({
    fanoutCompletedAt: null,
    persistenceCompletedAt: null,
    realtimeCompletedAt: null,
    pushCompletedAt: null,
  });
  assert.equal(notificationOutboxService.getLatestCompletionAt(event), null);
});

test("isAllStagesTerminal: all terminal → true", () => {
  const event = makeOutbox();
  assert.equal(notificationOutboxService.isAllStagesTerminal(event), true);
});

test("isAllStagesTerminal: one PENDING → false", () => {
  const event = makeOutbox({ realtimeStatus: Status.PENDING });
  assert.equal(notificationOutboxService.isAllStagesTerminal(event), false);
});
