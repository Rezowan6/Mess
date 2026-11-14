import sequelize from "@/configs/db.js";
import { appTime, APP_TIMEZONE } from "@/configs/time.js";
import { getAppDate } from "@/utils/date.util.js";
import { logger } from "@/utils/logger.js";
import { MealSession } from "@/modules/mealSession/mealSession.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { User } from "@/models/index.js";
import { MealPreference } from "@/modules/MealPreference/mealPreference.model.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { MealEntry } from "@/modules/mealEntry/mealEntry.model.js";
import { MealRequestGenerationJob } from "@/modules/mealRequest/mealRequestGenerationJob.model.js";
import { MealRequestApprovalJob } from "@/modules/mealRequest/mealRequestApprovalJob.model.js";
import { MealRequestApprovalJobItem } from "@/modules/mealRequest/mealRequestApprovalJobItem.model.js";
import { MealRequestNotificationOutbox } from "@/modules/mealRequest/mealRequestNotificationOutbox.model.js";
import { MealRequestAutomationOutbox } from "@/modules/mealRequest/mealRequestAutomationOutbox.model.js";
import { MealRequestGenerationOutbox } from "@/modules/mealRequest/mealRequestGenerationOutbox.model.js";
import { MealRequestSchedulerLock } from "@/modules/mealRequest/mealRequestSchedulerLock.model.js";
import { MealRequestRealtimeRelayState } from "@/modules/mealRequest/mealRequestRealtimeRelayState.model.js";
import { mealRequestGenerationJobService } from "@/modules/mealRequest/mealRequestGenerationJob.service.js";
import { mealRequestApprovalJobService } from "@/modules/mealRequest/mealRequestApprovalJob.service.js";
import { mealPreferenceRepository } from "@/modules/MealPreference/mealPreference.repository.js";
import { mealRequestRepository } from "@/modules/mealRequest/mealRequest.repository.js";
import { mealEntryRepository } from "@/modules/mealEntry/mealEntry.repository.js";
import { mealSessionRepository } from "@/modules/mealSession/mealSession.repository.js";
import { getLoadTestConfig, LoadTestConfig } from "./load-test.config.js";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

interface TestMetrics {
  operation: string;
  totalTimeMs: number;
  throughput: number;
  queryCount: number;
  memoryUsedMB: number;
  cpuUsagePercent: number;
  failedBatches: number;
  retriedBatches: number;
  lockWaitTimeMs: number;
  eventEmissionRate: number;
}

interface LoadTestResults {
  profile: string;
  config: LoadTestConfig;
  startTime: Date;
  endTime: Date;
  totalDurationMs: number;
  metrics: TestMetrics[];
  bottlenecks: string[];
  recommendations: string[];
}

const memUsageStart = process.memoryUsage();

function getMemoryUsageMB(): number {
  const usage = process.memoryUsage();
  return (usage.heapUsed - memUsageStart.heapUsed) / 1024 / 1024;
}

async function measureOperation<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<{ result: T; metrics: Partial<TestMetrics> }> {
  const startMem = process.memoryUsage().heapUsed;
  const startTime = performance.now();
  const startCpu = process.cpuUsage();

  let queryCount = 0;
  const originalQuery = sequelize.query.bind(sequelize);
  sequelize.query = async (...args) => {
    queryCount++;
    return originalQuery(...args);
  };

  try {
    const result = await fn();
    const endTime = performance.now();
    const endCpu = process.cpuUsage(startCpu);
    const endMem = process.memoryUsage().heapUsed;

    return {
      result,
      metrics: {
        operation,
        totalTimeMs: endTime - startTime,
        queryCount,
        memoryUsedMB: (endMem - startMem) / 1024 / 1024,
        cpuUsagePercent: (endCpu.user + endCpu.system) / 1000 / ((endTime - startTime) / 1000) * 100,
      },
    };
  } finally {
    sequelize.query = originalQuery;
  }
}

async function seedTestData(config: LoadTestConfig): Promise<{
  tenantIds: number[];
  userIds: number[];
  mealSessionIds: number[];
}> {
  logger.info({ config }, "Seeding test data...");

  const tenantIds: number[] = [];
  const userIds: number[] = [];
  const mealSessionIds: number[] = [];

  await sequelize.transaction(async (tx) => {
    for (let t = 0; t < config.tenantCount; t++) {
      const tenantId = t + 1;
      tenantIds.push(tenantId);

      const users = Array.from({ length: config.membersPerTenant }, (_, i) => ({
        id: tenantId * 100000 + i + 1,
        name: `User ${tenantId}-${i + 1}`,
        email: `user${tenantId}-${i + 1}@test.com`,
        password: "hashed",
        avatar: null,
        isEmailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      await User.bulkCreate(users, { transaction: tx, validate: false });
      userIds.push(...users.map((u) => u.id));

      const memberships = users.map((u) => ({
        tenantId,
        userId: u.id,
        role: "member",
        status: "active",
        joinedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      await TenantMembership.bulkCreate(memberships, { transaction: tx, validate: false });

      for (let s = 0; s < config.mealSessionsPerTenant; s++) {
        const mealSessionId = await MealSession.create(
          {
            tenantId,
            name: `Session ${s + 1}`,
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            status: "active",
            startDate: new Date(),
            endDate: appTime().add(config.daysToGenerate, "day").toDate(),
          },
          { transaction: tx },
        ).then((ms) => ms.id);
        mealSessionIds.push(mealSessionId);
      }
    }
  });

  logger.info(
    { tenantCount: tenantIds.length, userCount: userIds.length, sessionCount: mealSessionIds.length },
    "Test data seeded",
  );

  return { tenantIds, userIds, mealSessionIds };
}

async function seedPreferences(
  tenantIds: number[],
  userIds: number[],
  mealSessionIds: number[],
): Promise<void> {
  logger.info("Seeding meal preferences...");

  const preferences = [];
  for (const tenantId of tenantIds) {
    const tenantUsers = userIds.filter((u) => u >= tenantId * 100000 && u < (tenantId + 1) * 100000);
    const tenantSessions = mealSessionIds.filter((s) => {
      return true;
    });

    for (const sessionId of tenantSessions) {
      for (const userId of tenantUsers) {
        preferences.push({
          tenantId,
          mealSessionId: sessionId,
          userId,
          breakfast: Math.random() > 0.3 ? 1 : 0,
          lunch: Math.random() > 0.2 ? 1 : 0,
          dinner: Math.random() > 0.1 ? 1 : 0,
          guestMeal: Math.random() > 0.8 ? 1 : 0,
          isActive: Math.random() > 0.1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }
  }

  const batchSize = 1000;
  for (let i = 0; i < preferences.length; i += batchSize) {
    await MealPreference.bulkCreate(preferences.slice(i, i + batchSize), { validate: false });
    if (i % 10000 === 0) {
      logger.info({ progress: i, total: preferences.length }, "Seeding preferences...");
    }
  }
  logger.info({ count: preferences.length }, "Preferences seeded");
}

async function runMealRequestGenerationTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running meal request generation test...");

  const { metrics } = await measureOperation("meal_request_generation", async () => {
    const targetDate = getAppDate();
    const jobsCreated = await mealRequestGenerationJobService.enqueueForDate(targetDate);
    logger.info({ jobsCreated }, "Generation jobs enqueued");

    let totalProcessed = 0;
    let completed = false;
    let attempts = 0;

    while (!completed && attempts < 100) {
      const workerId = `test-worker-${randomUUID()}`;
      const result = await mealRequestGenerationJobService.processOneBatch(workerId);
      if (result) totalProcessed++;
      if (!result) completed = true;
      attempts++;
    }

    logger.info({ totalProcessed }, "Generation test completed");
  });

  return {
    operation: "meal_request_generation",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: metrics.totalTimeMs ? (config.membersPerTenant * config.tenantCount) / (metrics.totalTimeMs / 1000) : 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runMealRequestApprovalTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running meal request approval test...");

  const { metrics } = await measureOperation("meal_request_approval", async () => {
    for (const tenantId of tenantIds) {
      for (const sessionId of mealSessionIds) {
        await mealRequestApprovalJobService.enqueue({
          tenantId,
          mealSessionId: sessionId,
          initiatedBy: tenantId * 100000 + 1,
          scope: "ALL_PENDING",
        });
      }
    }

    let totalProcessed = 0;
    let completed = false;
    let attempts = 0;

    while (!completed && attempts < 200) {
      const workerId = `test-approval-${randomUUID()}`;
      const result = await mealRequestApprovalJobService.processOneBatch(workerId);
      if (result) totalProcessed++;
      if (!result) completed = true;
      attempts++;
    }

    logger.info({ totalProcessed }, "Approval test completed");
  });

  return {
    operation: "meal_request_approval",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: metrics.totalTimeMs ? (config.membersPerTenant * config.tenantCount) / (metrics.totalTimeMs / 1000) : 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runMealEntryCreationTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running meal entry creation test...");

  const { metrics } = await measureOperation("meal_entry_creation", async () => {
    let totalCreated = 0;

    for (const tenantId of tenantIds) {
      for (const sessionId of mealSessionIds) {
        const approvedRequests = await MealRequest.findAll({
          where: { tenantId, mealSessionId: sessionId, status: "approved" },
          attributes: ["id", "tenantId", "mealSessionId", "userId", "date", "breakfast", "lunch", "dinner", "guestMeal"],
          limit: 1000,
        });

        if (approvedRequests.length > 0) {
          const { createdCount } = await mealEntryRepository.bulkCreate(
            approvedRequests.map((r) => ({
              tenantId: r.tenantId,
              mealSessionId: r.mealSessionId,
              mealRequestId: r.id,
              userId: r.userId,
              date: r.date,
              breakfast: r.breakfast,
              lunch: r.lunch,
              dinner: r.dinner,
              guestMeal: r.guestMeal,
            })),
            { validate: false },
          );
          totalCreated += createdCount;
        }
      }
    }

    logger.info({ totalCreated }, "Meal entry creation test completed");
  });

  return {
    operation: "meal_entry_creation",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: metrics.totalTimeMs ? (config.membersPerTenant * config.tenantCount) / (metrics.totalTimeMs / 1000) : 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runNotificationPersistenceTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running notification persistence test...");

  const { metrics } = await measureOperation("notification_persistence", async () => {
    const { mealRequestNotificationOutboxRepository } = await import(
      "@/modules/mealRequest/mealRequestNotificationOutbox.repository.js"
    );
    const { buildMealRequestNotificationEvent } = await import(
      "@/modules/mealRequest/mealRequestNotification.logic.js"
    );
    const { MealRequestNotificationEventType } = await import(
      "@/modules/mealRequest/mealRequestNotification.constants.js"
    );

    let totalPersisted = 0;

    for (const tenantId of tenantIds) {
      for (const sessionId of mealSessionIds) {
        const requests = await MealRequest.findAll({
          where: { tenantId, mealSessionId: sessionId },
          attributes: ["id", "tenantId", "mealSessionId", "userId", "date"],
          limit: 500,
        });

        if (requests.length > 0) {
          await sequelize.transaction(async (tx) => {
            await mealRequestNotificationOutboxRepository.enqueue(
              requests.map((r) =>
                buildMealRequestNotificationEvent({
                  eventType: MealRequestNotificationEventType.REQUEST_APPROVED,
                  mealRequestId: r.id,
                  tenantId: r.tenantId,
                  mealSessionId: r.mealSessionId,
                  userId: r.userId,
                  targetDate: appTime(r.date).format("YYYY-MM-DD"),
                  actorId: null,
                  actorType: "system",
                }),
              ),
              tx,
            );
            totalPersisted += requests.length;
          });
        }
      }
    }

    logger.info({ totalPersisted }, "Notification persistence test completed");
  });

  return {
    operation: "notification_persistence",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: metrics.totalTimeMs ? (config.membersPerTenant * config.tenantCount) / (metrics.totalTimeMs / 1000) : 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runRealtimeEventTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running realtime event throughput test...");

  const { metrics } = await measureOperation("realtime_events", async () => {
    const { socketService } = await import("@/socket/socket.service.js");
    const { SocketEvent } = await import("@/socket/socket-event.js");
    const { RealtimeResource, RealtimeAction } = await import("@/socket/realtime.constant.js");

    let eventsEmitted = 0;
    const startTime = Date.now();

    for (const tenantId of tenantIds) {
      for (const sessionId of mealSessionIds) {
        for (let i = 0; i < 100; i++) {
          socketService.emitToMealSession(tenantId, sessionId, SocketEvent.DATA_UPDATED, {
            resource: RealtimeResource.MEAL_REQUEST,
            action: RealtimeAction.UPDATED,
            tenantId,
            mealSessionId: sessionId,
          });
          eventsEmitted++;
        }
      }
    }

    const duration = Date.now() - startTime;
    logger.info({ eventsEmitted, durationMs: duration, rate: eventsEmitted / (duration / 1000) }, "Realtime test completed");
  });

  return {
    operation: "realtime_events",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runMealPlanningTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running meal planning summary test...");

  const { metrics } = await measureOperation("meal_planning", async () => {
    const { mealPlanningService } = await import("@/modules/mealPlanning/mealPlanning.service.js");

    let totalQueries = 0;

    for (const tenantId of tenantIds) {
      for (const sessionId of mealSessionIds) {
        await mealPlanningService.getDailyMealPlanning({
          tenantId,
          mealSessionId: sessionId,
          meal: "lunch",
          limit: 50,
        });
        totalQueries++;
      }
    }

    logger.info({ totalQueries }, "Meal planning test completed");
  });

  return {
    operation: "meal_planning",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: metrics.totalTimeMs ? tenantIds.length * mealSessionIds.length / (metrics.totalTimeMs / 1000) : 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

async function runConcurrentJobsTest(
  config: LoadTestConfig,
  tenantIds: number[],
  mealSessionIds: number[],
): Promise<TestMetrics> {
  logger.info("Running concurrent multi-tenant jobs test...");

  const { metrics } = await measureOperation("concurrent_jobs", async () => {
    const workerPromises: Promise<void>[] = [];

    for (let i = 0; i < config.workerConcurrency; i++) {
      workerPromises.push(
        (async () => {
          const workerId = `concurrent-${randomUUID()}`;
          for (let j = 0; j < 10; j++) {
            await mealRequestGenerationJobService.processOneBatch(workerId);
            await mealRequestApprovalJobService.processOneBatch(workerId);
          }
        })(),
      );
    }

    await Promise.all(workerPromises);
    logger.info("Concurrent jobs test completed");
  });

  return {
    operation: "concurrent_jobs",
    totalTimeMs: metrics.totalTimeMs || 0,
    throughput: 0,
    queryCount: metrics.queryCount || 0,
    memoryUsedMB: metrics.memoryUsedMB || 0,
    cpuUsagePercent: metrics.cpuUsagePercent || 0,
    failedBatches: 0,
    retriedBatches: 0,
    lockWaitTimeMs: 0,
    eventEmissionRate: 0,
  };
}

export async function runLoadTest(profile: string = "small"): Promise<LoadTestResults> {
  const config = getLoadTestConfig(profile);
  const startTime = new Date();

  logger.info({ profile, config }, "Starting load test");

  try {
    await sequelize.authenticate();
    logger.info("Database connected");

    const { tenantIds, userIds, mealSessionIds } = await seedTestData(config);
    await seedPreferences(tenantIds, userIds, mealSessionIds);

    const metrics: TestMetrics[] = [];

    metrics.push(await runMealRequestGenerationTest(config, tenantIds, mealSessionIds));
    metrics.push(await runMealRequestApprovalTest(config, tenantIds, mealSessionIds));
    metrics.push(await runMealEntryCreationTest(config, tenantIds, mealSessionIds));
    metrics.push(await runNotificationPersistenceTest(config, tenantIds, mealSessionIds));
    metrics.push(await runRealtimeEventTest(config, tenantIds, mealSessionIds));
    metrics.push(await runMealPlanningTest(config, tenantIds, mealSessionIds));
    metrics.push(await runConcurrentJobsTest(config, tenantIds, mealSessionIds));

    const endTime = new Date();
    const totalDurationMs = endTime.getTime() - startTime.getTime();

    const bottlenecks: string[] = [];
    const recommendations: string[] = [];

    for (const m of metrics) {
      if (m.queryCount > 1000) {
        bottlenecks.push(`${m.operation}: High query count (${m.queryCount})`);
        recommendations.push(`${m.operation}: Consider batch operations or query optimization`);
      }
      if (m.totalTimeMs > 30000) {
        bottlenecks.push(`${m.operation}: Slow execution (${m.totalTimeMs}ms)`);
        recommendations.push(`${m.operation}: Review indexes and batch sizes`);
      }
      if (m.memoryUsedMB > 100) {
        bottlenecks.push(`${m.operation}: High memory usage (${m.memoryUsedMB}MB)`);
        recommendations.push(`${m.operation}: Implement streaming or pagination`);
      }
    }

    if (config.dbPoolSize < config.workerConcurrency * 2) {
      bottlenecks.push(`Connection pool (${config.dbPoolSize}) may be insufficient for ${config.workerConcurrency} workers`);
      recommendations.push("Increase DB_POOL_MAX to at least 2x worker concurrency");
    }

    return {
      profile,
      config,
      startTime,
      endTime,
      totalDurationMs,
      metrics,
      bottlenecks,
      recommendations,
    };
  } catch (error) {
    logger.error({ error }, "Load test failed");
    throw error;
  }
}

async function printResults(results: LoadTestResults): Promise<void> {
  console.log("\n========== LOAD TEST RESULTS ==========");
  console.log(`Profile: ${results.profile}`);
  console.log(`Duration: ${results.totalDurationMs}ms`);
  console.log(`Config: ${JSON.stringify(results.config, null, 2)}`);
  console.log("\n--- Metrics ---");
  for (const m of results.metrics) {
    console.log(`${m.operation}:`);
    console.log(`  Time: ${m.totalTimeMs.toFixed(2)}ms`);
    console.log(`  Throughput: ${m.throughput.toFixed(2)}/sec`);
    console.log(`  Queries: ${m.queryCount}`);
    console.log(`  Memory: ${m.memoryUsedMB.toFixed(2)}MB`);
    console.log(`  CPU: ${m.cpuUsagePercent.toFixed(2)}%`);
  }
  console.log("\n--- Bottlenecks ---");
  for (const b of results.bottlenecks) console.log(`  - ${b}`);
  console.log("\n--- Recommendations ---");
  for (const r of results.recommendations) console.log(`  - ${r}`);
  console.log("\n========================================\n");
}

const profile = process.argv[2] || "small";
const results = await runLoadTest(profile);
await printResults(results);
process.exit(0);