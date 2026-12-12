import assert from "node:assert/strict";
import test from "node:test";
import {
  getStagesForSource,
  isStageSupported,
} from "../src/modules/notificationMonitoring/notificationMonitoring.logic.js";
import {
  notificationMonitoringListQuerySchema,
  notificationMonitoringSourceEventParamSchema,
  notificationMonitoringRetryBatchSchema,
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

test("batch retry validation is strict, bounded, source-aware, and deterministic", () => {
  const item = {
    source: "general",
    sourceEventId: "42",
    stage: "push",
  } as const;
  assert.equal(
    notificationMonitoringRetryBatchSchema.safeParse({ items: [item, item] })
      .success,
    false,
  );
  assert.equal(
    notificationMonitoringRetryBatchSchema.safeParse({
      items: [{ ...item, extra: true }],
    }).success,
    false,
  );
  assert.equal(
    notificationMonitoringRetryBatchSchema.safeParse({
      items: [{ source: "meal", sourceEventId: "42", stage: "fanout" }],
    }).success,
    false,
  );
  assert.equal(
    notificationMonitoringRetryBatchSchema.safeParse({
      items: Array.from({ length: 21 }, (_, index) => ({
        source: "general",
        sourceEventId: String(index + 1),
        stage: "push",
      })),
    }).success,
    false,
  );
  assert.equal(
    notificationMonitoringRetryBatchSchema.safeParse({ items: [item] }).success,
    true,
  );
});

test("global monitoring pages are bounded before candidate-cap ambiguity", () => {
  assert.equal(
    notificationMonitoringListQuerySchema.safeParse({ page: 50, limit: 20 })
      .success,
    true,
  );
  assert.equal(
    notificationMonitoringListQuerySchema.safeParse({ page: 51, limit: 20 })
      .success,
    false,
  );
});
