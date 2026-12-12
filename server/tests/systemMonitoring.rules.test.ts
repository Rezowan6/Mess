import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isLeaseStuck,
  monitoringAlertKey,
  normalizeSourceStatus,
  toPaginationMeta,
} from "../src/modules/systemMonitoring/systemMonitoring.rules.ts";

describe("system monitoring rules", () => {
  it("maps source status without using createdAt", () => {
    assert.equal(normalizeSourceStatus("queued"), "pending");
    assert.equal(normalizeSourceStatus("locked"), "processing");
    assert.equal(normalizeSourceStatus("completed"), "completed");
    assert.equal(normalizeSourceStatus("unknown"), "pending");
  });

  it("marks stuck only when processing and lease is expired", () => {
    const past = new Date(Date.now() - 1_000);
    const future = new Date(Date.now() + 60_000);
    assert.equal(isLeaseStuck("processing", past), true);
    assert.equal(isLeaseStuck("processing", future), false);
    assert.equal(isLeaseStuck("pending", past), false);
    assert.equal(isLeaseStuck("processing", null), false);
  });

  it("builds pagination meta with totalPages", () => {
    assert.deepEqual(toPaginationMeta(2, 20, 45), {
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
    assert.equal(toPaginationMeta(1, 20, 0).totalPages, 0);
  });

  it("keeps one alert key per kind and source", () => {
    assert.equal(
      monitoringAlertKey("stuck", "current-bill-bulk"),
      monitoringAlertKey("stuck", "current-bill-bulk"),
    );
    assert.notEqual(
      monitoringAlertKey("stuck", "current-bill-bulk"),
      monitoringAlertKey("backlog", "current-bill-bulk"),
    );
  });
});
