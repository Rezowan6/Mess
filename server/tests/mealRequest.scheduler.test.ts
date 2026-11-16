import assert from "node:assert/strict";
import test from "node:test";
import { APP_TIMEZONE, appTime } from "../src/configs/time.js";
import {
  getMaghribTimeForDate,
  getMealAutomationRunAt,
  getMealAutomationRunAtForTargetDate,
  isMealAutomationDue,
} from "../src/jobs/mealRequest/mealRequest.time.js";
import {
  canAcquireSchedulerLease,
  canApproveMealDate,
  getNextMealAutomationDate,
} from "../src/jobs/mealRequest/mealRequest.scheduler.logic.js";
import { getAppDate } from "../src/utils/date.util.js";

test("Maghrib calculation and five-minute delay use the application calendar date", () => {
  const date = "2026-11-13";
  const maghrib = getMaghribTimeForDate(date);
  const runAt = getMealAutomationRunAt(date);

  assert.equal(Number.isFinite(maghrib.getTime()), true);
  assert.equal(appTime(maghrib).format("YYYY-MM-DD"), date);
  assert.equal(appTime(runAt).diff(appTime(maghrib), "minute", true), 5);
  assert.equal(appTime(getAppDate(date)).format("YYYY-MM-DD"), date);
  assert.equal(APP_TIMEZONE.length > 0, true);
});

test("scheduler catches a missed run after restart and waits before Maghrib + five", () => {
  const date = "2026-11-13";
  const runAt = getMealAutomationRunAt(date);

  assert.equal(isMealAutomationDue(new Date(runAt.getTime() - 1), date), false);
  assert.equal(isMealAutomationDue(runAt, date), true);
  assert.equal(
    isMealAutomationDue(new Date(runAt.getTime() + 60_000), date),
    true,
  );
});

test("database lease logic admits one leader and recovers expired scheduler leases", () => {
  const now = new Date("2026-11-13T12:00:00.000Z");
  const leaseExpiresAt = new Date(now.getTime() + 45_000);

  assert.equal(
    canAcquireSchedulerLease({
      lockedBy: "replica-a",
      leaseExpiresAt,
      owner: "replica-b",
      now,
    }),
    false,
  );
  assert.equal(
    canAcquireSchedulerLease({
      lockedBy: "replica-a",
      leaseExpiresAt,
      owner: "replica-a",
      now,
    }),
    true,
  );
  assert.equal(
    canAcquireSchedulerLease({
      lockedBy: "replica-a",
      leaseExpiresAt,
      owner: "replica-b",
      now: leaseExpiresAt,
    }),
    true,
  );
});

test("scheduler catch-up advances one missed date at a time without scheduling future dates", () => {
  assert.equal(getNextMealAutomationDate(null, "2026-11-13"), "2026-11-13");
  assert.equal(
    getNextMealAutomationDate("2026-11-10", "2026-11-13"),
    "2026-11-11",
  );
  assert.equal(getNextMealAutomationDate("2026-11-13", "2026-11-13"), null);
  assert.equal(getNextMealAutomationDate("2026-11-14", "2026-11-13"), null);
});

test("automatic approval rejects tomorrow while allowing today's and past dates", () => {
  assert.equal(canApproveMealDate("2026-11-12", "2026-11-13"), true);
  assert.equal(canApproveMealDate("2026-11-13", "2026-11-13"), true);
  assert.equal(canApproveMealDate("2026-11-14", "2026-11-13"), false);
});

test("automatic approval runs with the prior day's automation for the target meal date", () => {
  const targetDate = "2026-11-14";
  const runAt = getMealAutomationRunAtForTargetDate(targetDate);
  const schedulerRunAt = getMealAutomationRunAt("2026-11-13");

  assert.equal(runAt.getTime(), schedulerRunAt.getTime());
  assert.equal(
    appTime(runAt).format("YYYY-MM-DD"),
    "2026-11-13",
  );
  assert.equal(isMealAutomationDue(runAt, "2026-11-13"), true);
  assert.equal(
    isMealAutomationDue(new Date(runAt.getTime() - 1_000), "2026-11-13"),
    false,
  );
  assert.equal(
    isMealAutomationDue(runAt, targetDate),
    false,
  );
});
