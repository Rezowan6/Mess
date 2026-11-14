import { logger } from "./logger.js";

export interface JobMetrics {
  jobsQueued: number;
  jobsProcessing: number;
  jobsCompleted: number;
  jobsFailed: number;
  batchThroughput: number;
  avgBatchDurationMs: number;
  workerHeartbeat: Date | null;
  retryCount: number;
  outboxBacklog: number;
  notificationPersistenceLatencyMs: number;
  dbConnectionPoolUsage: number;
}

export interface MetricTags {
  tenantId?: number;
  mealSessionId?: number;
  workerId?: string;
  jobType?: "generation" | "approval" | "notification" | "realtime" | "persistence" | "push";
  operation?: string;
}

type MetricValue = number | string | boolean;

interface MetricPoint {
  name: string;
  value: MetricValue;
  tags: MetricTags;
  timestamp: Date;
}

class MetricsCollector {
  private counters = new Map<string, number>();
  private gauges = new Map<string, MetricValue>();
  private histograms = new Map<string, number[]>();
  private flushInterval: NodeJS.Timeout | null = null;
  private readonly maxHistogramSize = 1000;

  constructor() {
    this.flushInterval = setInterval(() => this.flush(), 30000);
    this.flushInterval.unref();
  }

  incrementCounter(name: string, tags: MetricTags = {}, value = 1): void {
    const key = this.makeKey(name, tags);
    this.counters.set(key, (this.counters.get(key) || 0) + value);
  }

  setGauge(name: string, value: MetricValue, tags: MetricTags = {}): void {
    const key = this.makeKey(name, tags);
    this.gauges.set(key, value);
  }

  recordHistogram(name: string, value: number, tags: MetricTags = {}): void {
    const key = this.makeKey(name, tags);
    const arr = this.histograms.get(key) || [];
    arr.push(value);
    if (arr.length > this.maxHistogramSize) arr.shift();
    this.histograms.set(key, arr);
  }

  private makeKey(name: string, tags: MetricTags): string {
    const tagStr = Object.entries(tags)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${v}`)
      .join(",");
    return tagStr ? `${name}{${tagStr}}` : name;
  }

  private flush(): void {
    const now = new Date();

    for (const [key, value] of this.counters) {
      logger.info({ metric: key, value, type: "counter", timestamp: now }, "Metric");
    }

    for (const [key, value] of this.gauges) {
      logger.info({ metric: key, value, type: "gauge", timestamp: now }, "Metric");
    }

    for (const [key, values] of this.histograms) {
      if (values.length === 0) continue;
      const sorted = [...values].sort((a, b) => a - b);
      const sum = sorted.reduce((a, b) => a + b, 0);
      const count = sorted.length;
      const mean = sum / count;
      const p50 = sorted[Math.floor(count * 0.5)];
      const p95 = sorted[Math.floor(count * 0.95)];
      const p99 = sorted[Math.floor(count * 0.99)];
      const min = sorted[0];
      const max = sorted[count - 1];

      logger.info(
        {
          metric: key,
          count,
          sum,
          mean,
          min,
          max,
          p50,
          p95,
          p99,
          type: "histogram",
          timestamp: now,
        },
        "Metric",
      );
    }

    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
  }

  stop(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
    this.flush();
  }
}

export const metrics = new MetricsCollector();

export function recordJobQueued(jobType: "generation" | "approval" | "notification" | "persistence" | "push", tags: MetricTags = {}): void {
  metrics.incrementCounter("jobs_queued", { ...tags, jobType }, 1);
}

export function recordJobProcessing(jobType: "generation" | "approval" | "notification" | "persistence" | "push", tags: MetricTags = {}): void {
  metrics.incrementCounter("jobs_processing", { ...tags, jobType }, 1);
}

export function recordJobCompleted(jobType: "generation" | "approval" | "notification" | "persistence" | "push", tags: MetricTags = {}): void {
  metrics.incrementCounter("jobs_completed", { ...tags, jobType }, 1);
}

export function recordJobFailed(jobType: "generation" | "approval" | "notification" | "persistence" | "push", tags: MetricTags = {}): void {
  metrics.incrementCounter("jobs_failed", { ...tags, jobType }, 1);
}

export function recordBatchThroughput(jobType: "generation" | "approval" | "notification" | "realtime" | "persistence" | "push", count: number, durationMs: number, tags: MetricTags = {}): void {
  metrics.recordHistogram("batch_throughput_per_sec", (count / durationMs) * 1000, { ...tags, jobType });
  metrics.recordHistogram("batch_duration_ms", durationMs, { ...tags, jobType });
}

export function recordWorkerHeartbeat(workerId: string, tags: MetricTags = {}): void {
  metrics.setGauge("worker_heartbeat", Date.now(), { ...tags, workerId });
}

export function recordRetry(tags: MetricTags = {}): void {
  metrics.incrementCounter("retries", tags, 1);
}

export function recordOutboxBacklog(count: number, tags: MetricTags = {}): void {
  metrics.setGauge("outbox_backlog", count, tags);
}

export function recordNotificationPersistenceLatency(latencyMs: number, tags: MetricTags = {}): void {
  metrics.recordHistogram("notification_persistence_latency_ms", latencyMs, tags);
}

export function recordDbConnectionPoolUsage(used: number, max: number, tags: MetricTags = {}): void {
  metrics.setGauge("db_pool_used", used, tags);
  metrics.setGauge("db_pool_max", max, tags);
  metrics.setGauge("db_pool_usage_percent", (used / max) * 100, tags);
}

export function recordLockWaitTime(waitMs: number, tags: MetricTags = {}): void {
  metrics.recordHistogram("lock_wait_time_ms", waitMs, tags);
}

export function recordEventEmissionRate(eventsPerSec: number, tags: MetricTags = {}): void {
  metrics.setGauge("event_emission_rate", eventsPerSec, tags);
}

export function createScopedMetrics(baseTags: MetricTags) {
  return {
    incrementCounter: (name: string, value?: number) => metrics.incrementCounter(name, baseTags, value),
    setGauge: (name: string, value: MetricValue) => metrics.setGauge(name, value, baseTags),
    recordHistogram: (name: string, value: number) => metrics.recordHistogram(name, value, baseTags),
    recordBatchThroughput: (jobType: "generation" | "approval" | "notification" | "realtime" | "persistence" | "push", count: number, durationMs: number) =>
      recordBatchThroughput(jobType, count, durationMs, baseTags),
    recordWorkerHeartbeat: (workerId: string) => recordWorkerHeartbeat(workerId, baseTags),
    recordRetry: () => recordRetry(baseTags),
    recordOutboxBacklog: (count: number) => recordOutboxBacklog(count, baseTags),
    recordNotificationPersistenceLatency: (latencyMs: number) =>
      recordNotificationPersistenceLatency(latencyMs, baseTags),
    recordDbConnectionPoolUsage: (used: number, max: number) =>
      recordDbConnectionPoolUsage(used, max, baseTags),
    recordLockWaitTime: (waitMs: number) => recordLockWaitTime(waitMs, baseTags),
    recordEventEmissionRate: (rate: number) => recordEventEmissionRate(rate, baseTags),
  };
}