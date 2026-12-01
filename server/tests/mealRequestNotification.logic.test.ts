import assert from "node:assert/strict";
import test from "node:test";
import { MealRequestNotificationEventType } from "../src/modules/mealRequestNotification/mealRequestNotification.constants";
import {
  buildMealNotificationInvalidationPayload,
  emitMealNotificationInvalidations,
  getMealNotificationRetryDelayMs,
  buildMealRequestNotificationEvent,
  groupMealNotificationInvalidations,
  shouldRetryMealNotificationPush,
} from "../src/modules/mealRequestNotification/mealRequestNotification.logic.js";

test("builds stable, recipient-scoped request notification events", () => {
  const event = buildMealRequestNotificationEvent({
    eventType: MealRequestNotificationEventType.REQUEST_APPROVED,
    mealRequestId: 91,
    tenantId: 3,
    mealSessionId: 8,
    userId: 17,
    targetDate: "2026-11-14",
    actorId: null,
    actorType: "system",
  });

  assert.equal(event.eventKey, "meal-request-approved:91");
  assert.equal(event.userId, 17);
  assert.equal(event.actorId, null);
  assert.equal(event.actorType, "system");
  assert.equal(event.notificationType, "MEAL_REQUEST_APPROVED");
  assert.match(event.message, /14 Nov 2026/);
});

test("groups room invalidations by tenant and session without recipient data", () => {
  const grouped = groupMealNotificationInvalidations([
    { tenantId: 1, mealSessionId: 2 },
    { tenantId: 1, mealSessionId: 2 },
    { tenantId: 1, mealSessionId: 3 },
    { tenantId: 2, mealSessionId: 2 },
  ]);

  assert.deepEqual(grouped, [
    { tenantId: 1, mealSessionId: 2 },
    { tenantId: 1, mealSessionId: 3 },
    { tenantId: 2, mealSessionId: 2 },
  ]);
});

test("emits only the minimal room payload and propagates socket failures", () => {
  const payloads: unknown[] = [];
  emitMealNotificationInvalidations(
    [
      { tenantId: 1, mealSessionId: 2 },
      { tenantId: 1, mealSessionId: 2 },
    ],
    (payload) => payloads.push(payload),
  );
  assert.deepEqual(payloads, [buildMealNotificationInvalidationPayload(1, 2)]);
  assert.throws(() =>
    emitMealNotificationInvalidations(
      [{ tenantId: 1, mealSessionId: 2 }],
      () => {
        throw new Error("socket unavailable");
      },
    ),
  );
});

test("push failures are retryable while disabled or empty delivery is complete", () => {
  assert.equal(shouldRetryMealNotificationPush({ failed: 1 }), true);
  assert.equal(shouldRetryMealNotificationPush({ failed: 0 }), false);
});

test("notification retries use capped exponential backoff with jitter", () => {
  assert.equal(
    getMealNotificationRetryDelayMs(3, () => 0),
    2_000,
  );
  assert.equal(
    getMealNotificationRetryDelayMs(3, () => 0.999),
    5_996,
  );
  assert.equal(
    getMealNotificationRetryDelayMs(20, () => 0.5),
    900_000,
  );
});
