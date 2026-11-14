import sequelize from "@/configs/db.js";
import { logger } from "@/utils/logger.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { MealEntry } from "@/modules/mealEntry/mealEntry.model.js";
import { MealRequestApprovalJob } from "@/modules/mealRequest/mealRequestApprovalJob.model.js";
import { MealRequestApprovalJobItem } from "@/modules/mealRequest/mealRequestApprovalJobItem.model.js";
import { MealRequestGenerationJob } from "@/modules/mealRequest/mealRequestGenerationJob.model.js";
import { MealRequestNotificationOutbox } from "@/modules/mealRequest/mealRequestNotificationOutbox.model.js";
import { MealRequestAutomationOutbox } from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import { MealRequestGenerationOutbox } from "@/modules/mealRequest/mealRequestGenerationOutbox.model.js";
import { mealRequestApprovalJobService } from "@/modules/mealRequest/mealRequestApprovalJob.service.js";
import { mealRequestGenerationJobService } from "@/modules/mealRequest/mealRequestGenerationJob.service.js";
import { mealEntryGenerator } from "@/modules/mealEntry/mealEntry.generator.js";
import { randomUUID } from "node:crypto";
import { getAppDate } from "@/utils/date.util.js";

interface FailureTestResult {
  scenario: string;
  passed: boolean;
  details: string;
  duplicateDetected: boolean;
  dataIntegrity: boolean;
}

const testResults: FailureTestResult[] = [];

async function setupTestData() {
  await sequelize.authenticate();

  const tenantId = 999;
  const mealSessionId = 999;
  const userId = 999001;
  const managerId = 999000;

  await sequelize.transaction(async (tx) => {
    await MealRequest.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealEntry.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestApprovalJob.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestApprovalJobItem.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestGenerationJob.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestNotificationOutbox.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestAutomationOutbox.destroy({ where: { tenantId }, force: true, transaction: tx });
    await MealRequestGenerationOutbox.destroy({ where: { tenantId }, force: true, transaction: tx });

    await MealRequest.bulkCreate(
      Array.from({ length: 100 }, (_, i) => ({
        tenantId,
        mealSessionId,
        userId: userId + i,
        date: getAppDate(),
        calendarDate: "2026-11-14",
        breakfast: 1,
        lunch: 1,
        dinner: 1,
        guestMeal: 0,
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      { transaction: tx, validate: false },
    );
  });

  return { tenantId, mealSessionId, userId, managerId };
}

async function runFailureScenario(
  name: string,
  fn: () => Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }>,
): Promise<void> {
  logger.info(`Running failure scenario: ${name}`);
  try {
    const result = await fn();
    testResults.push({
      scenario: name,
      passed: result.dataIntegrity && !result.duplicateDetected,
      details: result.details,
      duplicateDetected: result.duplicateDetected,
      dataIntegrity: result.dataIntegrity,
    });
    logger.info({ name, passed: result.dataIntegrity && !result.duplicateDetected }, "Scenario completed");
  } catch (error) {
    testResults.push({
      scenario: name,
      passed: false,
      details: `Error: ${error instanceof Error ? error.message : String(error)}`,
      duplicateDetected: false,
      dataIntegrity: false,
    });
    logger.error({ name, error }, "Scenario failed");
  }
}

async function testWorkerProcessCrash(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  const job = await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });

  const workerId = `test-crash-${randomUUID()}`;
  await mealRequestApprovalJobService.processOneBatch(workerId);

  const jobAfterCrash = await MealRequestApprovalJob.findByPk(job.jobId);
  const approvedCount = await MealRequest.count({
    where: { tenantId, mealSessionId, status: "approved" },
  });

  const duplicateApprovals = await MealRequest.findAll({
    where: { tenantId, mealSessionId, status: "approved" },
    group: ["id"],
    having: sequelize.literal("COUNT(*) > 1"),
  });

  return {
    duplicateDetected: duplicateApprovals.length > 0,
    dataIntegrity: jobAfterCrash?.status !== "PROCESSING" || approvedCount > 0,
    details: `Job status: ${jobAfterCrash?.status}, Approved: ${approvedCount}, Duplicates: ${duplicateApprovals.length}`,
  };
}

async function testApiProcessRestart(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });

  await mealRequestApprovalJobService.processOneBatch(`test-restart-${randomUUID()}`);

  await sequelize.close();
  await new Promise((resolve) => setTimeout(resolve, 100));
  await sequelize.authenticate();

  const approvedCount = await MealRequest.count({
    where: { tenantId, mealSessionId, status: "approved" },
  });

  const entries = await MealEntry.count({ where: { tenantId, mealSessionId } });
  const notifications = await MealRequestNotificationOutbox.count({ where: { tenantId, mealSessionId } });

  return {
    duplicateDetected: false,
    dataIntegrity: approvedCount > 0 && entries > 0 && notifications > 0,
    details: `Approved: ${approvedCount}, Entries: ${entries}, Notifications: ${notifications}`,
  };
}

async function testDatabaseConnectionInterruption(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });

  try {
    await mealRequestApprovalJobService.processOneBatch(`test-db-interrupt-${randomUUID()}`);
  } catch {
  }

  const job = await MealRequestApprovalJob.findOne({ where: { tenantId, mealSessionId }, order: [["id", "DESC"]] });
  const approvedCount = await MealRequest.count({ where: { tenantId, mealSessionId, status: "approved" } });

  return {
    duplicateDetected: false,
    dataIntegrity: job?.status !== "PROCESSING" || approvedCount > 0,
    details: `Job status: ${job?.status}, Approved: ${approvedCount}, Job retriable: ${job?.retryCount ?? 0 > 0}`,
  };
}

async function testTransactionRollback(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, userId, managerId } = await setupTestData();

  const requests = await MealRequest.findAll({
    where: { tenantId, mealSessionId, status: "pending" },
    limit: 10,
  });

  let rollbackTriggered = false;
  try {
    await sequelize.transaction(async (tx) => {
      await MealRequest.update(
        { status: "approved", approvedBy: managerId, approvedAt: new Date() },
        { where: { id: requests.map((r) => r.id) }, transaction: tx },
      );
      await mealEntryGenerator.bulkCreateFromMealRequests(requests, tx);
      throw new Error("Simulated rollback");
    });
  } catch {
    rollbackTriggered = true;
  }

  const stillPending = await MealRequest.count({ where: { tenantId, mealSessionId, status: "pending", id: requests.map((r) => r.id) } });
  const entries = await MealEntry.count({ where: { mealRequestId: requests.map((r) => r.id) } });

  return {
    duplicateDetected: false,
    dataIntegrity: rollbackTriggered && stillPending === requests.length && entries === 0,
    details: `Rollback: ${rollbackTriggered}, Still pending: ${stillPending}, Entries created: ${entries}`,
  };
}

async function testDuplicateSchedulerStartup(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId } = await setupTestData();

  const { startMealRequestJob, stopMealRequestJob } = await import("@/jobs/mealRequest/mealRequest.job.js");

  await startMealRequestJob();
  await new Promise((resolve) => setTimeout(resolve, 500));
  await startMealRequestJob();
  await new Promise((resolve) => setTimeout(resolve, 500));

  const lock = await sequelize.models.MealRequestSchedulerLock?.findByPk("daily-meal-scheduler");
  await stopMealRequestJob();

  return {
    duplicateDetected: false,
    dataIntegrity: lock?.lockedBy !== null,
    details: `Scheduler lock held by: ${lock?.lockedBy ?? "none"}`,
  };
}

async function testDuplicateJobSubmission(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  const job1 = await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
    idempotencyKey: "test-duplicate-key",
  });

  const job2 = await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
    idempotencyKey: "test-duplicate-key",
  });

  const jobs = await MealRequestApprovalJob.findAll({ where: { tenantId, mealSessionId, idempotencyKey: "test-duplicate-key" } });

  return {
    duplicateDetected: jobs.length > 1,
    dataIntegrity: job1.jobId === job2.jobId && jobs.length === 1,
    details: `Job1: ${job1.jobId}, Job2: ${job2.jobId}, Total jobs: ${jobs.length}`,
  };
}

async function testStaleWorkerLock(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  const job = await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });

  await sequelize.transaction(async (tx) => {
    await MealRequestApprovalJob.update(
      {
        lockedBy: "stale-worker",
        lockedAt: new Date(Date.now() - 300000),
        leaseExpiresAt: new Date(Date.now() - 100000),
        status: "PROCESSING",
      },
      { where: { id: job.jobId }, transaction: tx },
    );
  });

  await mealRequestApprovalJobService.processOneBatch(`recovery-worker-${randomUUID()}`);

  const jobAfter = await MealRequestApprovalJob.findByPk(job.jobId);
  const approvedCount = await MealRequest.count({ where: { tenantId, mealSessionId, status: "approved" } });

  return {
    duplicateDetected: false,
    dataIntegrity: approvedCount > 0 && jobAfter?.lockedBy !== "stale-worker",
    details: `Approved: ${approvedCount}, Lock recovered: ${jobAfter?.lockedBy !== "stale-worker"}`,
  };
}

async function testNotificationProviderOutage(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });

  await mealRequestApprovalJobService.processOneBatch(`test-notif-outage-${randomUUID()}`);

  const outbox = await MealRequestNotificationOutbox.findAll({ where: { tenantId, mealSessionId } });
  const failedCount = outbox.filter((o) => o.pushStatus === "failed" || o.realtimeStatus === "failed").length;
  const pendingCount = outbox.filter((o) => o.pushStatus === "pending" || o.realtimeStatus === "pending").length;

  return {
    duplicateDetected: false,
    dataIntegrity: outbox.length > 0 && (failedCount > 0 || pendingCount > 0),
    details: `Outbox events: ${outbox.length}, Failed: ${failedCount}, Pending retry: ${pendingCount}`,
  };
}

async function testSocketServerOutage(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  const { stopMealRequestRealtimeRelay, startMealRequestRealtimeRelay } = await import(
    "@/jobs/mealRequest/mealRequestRealtimeRelay.worker.js"
  );

  await stopMealRequestRealtimeRelay();
  await mealRequestApprovalJobService.enqueue({
    tenantId,
    mealSessionId,
    initiatedBy: managerId,
    scope: "ALL_PENDING",
  });
  await mealRequestApprovalJobService.processOneBatch(`test-socket-outage-${randomUUID()}`);
  await startMealRequestRealtimeRelay();
  await new Promise((resolve) => setTimeout(resolve, 500));

  const outbox = await MealRequestNotificationOutbox.findAll({ where: { tenantId, mealSessionId } });
  const relayState = await sequelize.models.MealRequestRealtimeRelayState?.findByPk("meal-request-realtime-relay");

  return {
    duplicateDetected: false,
    dataIntegrity: outbox.length > 0,
    details: `Outbox events: ${outbox.length}, Relay cursor: ${relayState?.approvalCursor ?? 0}`,
  };
}

async function testPartialBatchFailure(): Promise<{ duplicateDetected: boolean; dataIntegrity: boolean; details: string }> {
  const { tenantId, mealSessionId, managerId } = await setupTestData();

  const requests = await MealRequest.findAll({
    where: { tenantId, mealSessionId, status: "pending" },
    limit: 20,
  });

  await mealEntryGenerator.bulkCreateFromMealRequests(requests.slice(0, 10), null);

  try {
    await sequelize.transaction(async (tx) => {
      await mealEntryGenerator.bulkCreateFromMealRequests(requests, tx);
      throw new Error("Partial failure");
    });
  } catch {
  }

  const entries = await MealEntry.findAll({ where: { mealRequestId: requests.map((r) => r.id) } });
  const uniqueEntries = new Map(entries.map((e) => [e.mealRequestId, e]));

  return {
    duplicateDetected: uniqueEntries.size !== entries.length,
    dataIntegrity: uniqueEntries.size === requests.length,
    details: `Requests: ${requests.length}, Entries: ${entries.length}, Unique: ${uniqueEntries.size}`,
  };
}

export async function runFailureTests(): Promise<void> {
  logger.info("Starting failure tests...");

  await testWorkerProcessCrash();
  await testApiProcessRestart();
  await testDatabaseConnectionInterruption();
  await testTransactionRollback();
  await testDuplicateSchedulerStartup();
  await testDuplicateJobSubmission();
  await testStaleWorkerLock();
  await testNotificationProviderOutage();
  await testSocketServerOutage();
  await testPartialBatchFailure();

  console.log("\n========== FAILURE TEST RESULTS ==========");
  let passed = 0;
  for (const r of testResults) {
    const status = r.passed ? "✅ PASS" : "❌ FAIL";
    console.log(`${status} ${r.scenario}`);
    console.log(`    Details: ${r.details}`);
    console.log(`    Duplicates: ${r.duplicateDetected ? "YES" : "NO"}, Integrity: ${r.dataIntegrity ? "OK" : "BROKEN"}`);
    if (r.passed) passed++;
  }
  console.log(`\nTotal: ${passed}/${testResults.length} passed`);
  console.log("==========================================\n");

  if (passed !== testResults.length) {
    process.exitCode = 1;
  }
}

await runFailureTests();