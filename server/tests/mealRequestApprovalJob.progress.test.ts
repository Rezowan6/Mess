import assert from "node:assert/strict";
import test from "node:test";
import { calculateApprovalJobProgress } from "../src/modules/mealRequestApprovedJob/mealRequestApprovalJob.progress";
import { MealRequestApprovalJobStatus as Status } from "../src/modules/mealRequestApprovedJob/mealRequestApprovalJob.interface";

test("empty approval jobs report complete only after scanning finishes", () => {
  assert.equal(
    calculateApprovalJobProgress({
      status: Status.PENDING,
      totalCount: 0,
      processedCount: 0,
      materializationComplete: false,
      retryRequested: false,
    }),
    0,
  );
  assert.equal(
    calculateApprovalJobProgress({
      status: Status.COMPLETED,
      totalCount: 0,
      processedCount: 0,
      materializationComplete: true,
      retryRequested: false,
    }),
    100,
  );
});

test("progress is bounded while discovery or retry work remains", () => {
  const progress = calculateApprovalJobProgress({
    status: Status.PROCESSING,
    totalCount: 100,
    processedCount: 100,
    materializationComplete: false,
    retryRequested: false,
  });
  const retryProgress = calculateApprovalJobProgress({
    status: Status.PENDING,
    totalCount: 100,
    processedCount: 100,
    materializationComplete: true,
    retryRequested: true,
  });

  assert.equal(progress, 99);
  assert.equal(retryProgress, 99);
});

test("progress floors partial batches and reaches 100 when fully drained", () => {
  assert.equal(
    calculateApprovalJobProgress({
      status: Status.PROCESSING,
      totalCount: 3,
      processedCount: 2,
      materializationComplete: true,
      retryRequested: false,
    }),
    66,
  );
  assert.equal(
    calculateApprovalJobProgress({
      status: Status.COMPLETED,
      totalCount: 3,
      processedCount: 3,
      materializationComplete: true,
      retryRequested: false,
    }),
    100,
  );
});
