import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRetryEligibility } from "../src/modules/notificationMonitoring/notificationMonitoring.logic.js";

test("notification retry eligibility is source-aware and deterministic", () => {
  const now = new Date("2026-12-12T00:00:00.000Z");
  const cases = [
    [
      "meal fanout",
      {
        source: "meal",
        stage: "fanout",
        status: "failed",
        attempts: 0,
        maxAttempts: 5,
        leaseExpiresAt: null,
      },
      "not_applicable",
    ],
    [
      "completed",
      {
        source: "general",
        stage: "push",
        status: "completed",
        attempts: 1,
        maxAttempts: 5,
        leaseExpiresAt: null,
        persistenceCompleted: true,
        notificationId: 7,
      },
      "already_completed",
    ],
    [
      "active lease",
      {
        source: "general",
        stage: "push",
        status: "processing",
        attempts: 1,
        maxAttempts: 5,
        leaseExpiresAt: new Date("2026-12-12T01:00:00.000Z"),
        persistenceCompleted: true,
        notificationId: 7,
      },
      "active_lease",
    ],
    [
      "exhausted",
      {
        source: "meal",
        stage: "push",
        status: "failed",
        attempts: 5,
        maxAttempts: 5,
        leaseExpiresAt: null,
        persistenceCompleted: true,
        notificationId: 7,
      },
      "max_attempts_reached",
    ],
    [
      "missing dependency",
      {
        source: "meal",
        stage: "realtime",
        status: "failed",
        attempts: 1,
        maxAttempts: 5,
        leaseExpiresAt: null,
        persistenceCompleted: false,
      },
      "dependency_not_completed",
    ],
    [
      "eligible expired lease",
      {
        source: "general",
        stage: "push",
        status: "processing",
        attempts: 1,
        maxAttempts: 5,
        leaseExpiresAt: new Date("2026-12-11T23:00:00.000Z"),
        persistenceCompleted: true,
        notificationId: 7,
      },
      "eligible",
    ],
  ] as const;
  for (const [, input, expected] of cases)
    assert.equal(
      evaluateRetryEligibility({ ...input, now } as any).reason,
      expected,
    );
});
