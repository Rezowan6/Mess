import assert from "node:assert/strict";
import test from "node:test";
import {
  getStagesForSource,
  isStageSupported,
} from "../src/modules/notificationMonitoring/notificationMonitoring.logic.js";
import {
  notificationMonitoringListQuerySchema,
  notificationMonitoringSourceEventParamSchema,
} from "../src/modules/notificationMonitoring/notificationMonitoring.validation.js";

test("source stage sets remain independent", () => {
  assert.deepEqual(getStagesForSource("general"), [
    "fanout",
    "persistence",
    "realtime",
    "push",
  ]);
  assert.deepEqual(getStagesForSource("meal"), [
    "persistence",
    "realtime",
    "push",
  ]);
  assert.equal(isStageSupported("meal", "fanout"), false);
  assert.equal(isStageSupported("general", "fanout"), true);
});

test("monitoring list validation rejects Meal fanout and reversed dates", () => {
  const result = notificationMonitoringListQuerySchema.safeParse({
    source: "meal",
    stage: "fanout",
    startDate: "2026-12-11T12:00:00.000Z",
    endDate: "2026-12-10T12:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("monitoring schemas reject unknown keys and ambiguous detail IDs", () => {
  assert.equal(
    notificationMonitoringListQuerySchema.safeParse({ unknown: "value" })
      .success,
    false,
  );
  assert.equal(
    notificationMonitoringSourceEventParamSchema.safeParse({
      source: "all",
      sourceEventId: "1",
    }).success,
    false,
  );
  assert.equal(
    notificationMonitoringSourceEventParamSchema.safeParse({
      source: "general",
      sourceEventId: "0",
    }).success,
    false,
  );
});

test("monitoring list validation provides bounded defaults", () => {
  const result = notificationMonitoringListQuerySchema.parse({});
  assert.equal(result.source, "all");
  assert.equal(result.page, 1);
  assert.equal(result.limit, 20);
  assert.equal(result.sortOrder, "DESC");
});
