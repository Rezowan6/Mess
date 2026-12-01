import assert from "node:assert/strict";
import test from "node:test";
import { UniqueConstraintError } from "sequelize";
import { IAutoMealPreference } from "../src/modules/mealRequestGenerationJob/mealRequestGenerationJob.interface";
import {
  buildAutoMealRequestBatch,
  filterExistingAutoMealRequests,
  getGenerationRetryDelayMs,
  isMealRequestUniqueConflict,
} from "../src/modules/mealRequestGenerationJob/mealRequestGenerationJob.logic.js";

const preference = (
  id: number,
  userId: number,
  values: Partial<IAutoMealPreference> = {},
): IAutoMealPreference => ({
  id,
  userId,
  breakfast: 1,
  lunch: 0.5,
  dinner: 1,
  guestMeal: 0,
  ...values,
});

test("builds a bounded-sized request batch with exact target quantities", () => {
  const preferences = Array.from({ length: 500 }, (_, index) =>
    preference(index + 1, index + 10),
  );
  const date = new Date("2026-11-13T18:00:00.000Z");
  const batch = buildAutoMealRequestBatch({
    preferences,
    tenantId: 7,
    mealSessionId: 12,
    date,
    calendarDate: "2026-11-14",
  });

  assert.equal(batch.requests.length, 500);
  assert.equal(batch.requests[0].tenantId, 7);
  assert.equal(batch.requests[0].mealSessionId, 12);
  assert.equal(batch.requests[0].calendarDate, "2026-11-14");
  assert.equal(batch.requests[0].breakfast, 1);
  assert.equal(batch.requests[0].lunch, 0.5);
  assert.equal(batch.requests[0].dinner, 1);
  assert.equal(batch.requests[0].guestMeal, 0);
  assert.equal(batch.requests[0].date, date);
});

test("deduplicates users and rejects invalid quantities without cross-tenant rows", () => {
  const batch = buildAutoMealRequestBatch({
    preferences: [
      preference(1, 21, { breakfast: "0.25" }),
      preference(2, 21, { breakfast: 4 }),
      preference(3, 22, { dinner: -1 }),
    ],
    tenantId: 4,
    mealSessionId: 9,
    date: new Date("2026-11-14T00:00:00.000Z"),
    calendarDate: "2026-11-14",
  });

  assert.deepEqual(
    batch.requests.map((request) => ({
      userId: request.userId,
      tenantId: request.tenantId,
      breakfast: request.breakfast,
    })),
    [{ userId: 21, tenantId: 4, breakfast: 0.25 }],
  );
  assert.equal(batch.duplicatePreferenceCount, 1);
  assert.equal(batch.invalidPreferenceCount, 1);
});

test("skips already-existing requests in one in-memory batch", () => {
  const requests = [{ userId: 1 }, { userId: 2 }, { userId: 3 }];
  const result = filterExistingAutoMealRequests(requests, new Set([1, 3]));

  assert.deepEqual(result.requests, [{ userId: 2 }]);
  assert.equal(result.existingCount, 2);
});

test("only recognizes the meal request calendar-day unique constraints", () => {
  const calendarDateConflict = new UniqueConstraintError({
    message: "Duplicate meal request",
    fields: {
      tenant_id: 1,
      meal_session_id: 2,
      user_id: 3,
      calendar_date: "2026-11-14",
    },
  });
  const unrelatedConflict = new UniqueConstraintError({
    message: "Duplicate email",
    fields: { email: "member@example.test" },
  });

  assert.equal(isMealRequestUniqueConflict(calendarDateConflict), true);
  assert.equal(isMealRequestUniqueConflict(unrelatedConflict), false);
  assert.equal(
    isMealRequestUniqueConflict(new Error("Database unavailable")),
    false,
  );
});

test("generation retries use bounded exponential backoff", () => {
  assert.equal(getGenerationRetryDelayMs(1), 2_000);
  assert.equal(getGenerationRetryDelayMs(20), 900_000);
});
