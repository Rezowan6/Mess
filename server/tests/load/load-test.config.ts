import { env } from "@/configs/env.js";

export interface LoadTestConfig {
  tenantCount: number;
  membersPerTenant: number;
  mealSessionsPerTenant: number;
  daysToGenerate: number;
  batchSize: number;
  workerConcurrency: number;
  dbPoolSize: number;
}

export const loadTestProfiles: Record<string, LoadTestConfig> = {
  small: {
    tenantCount: 10,
    membersPerTenant: 1000,
    mealSessionsPerTenant: 1,
    daysToGenerate: 7,
    batchSize: 100,
    workerConcurrency: 2,
    dbPoolSize: 10,
  },
  medium: {
    tenantCount: 50,
    membersPerTenant: 2000,
    mealSessionsPerTenant: 2,
    daysToGenerate: 30,
    batchSize: 200,
    workerConcurrency: 4,
    dbPoolSize: 20,
  },
  large: {
    tenantCount: 100,
    membersPerTenant: 5000,
    mealSessionsPerTenant: 3,
    daysToGenerate: 30,
    batchSize: 300,
    workerConcurrency: 8,
    dbPoolSize: 50,
  },
  xlarge: {
    tenantCount: 200,
    membersPerTenant: 10000,
    mealSessionsPerTenant: 4,
    daysToGenerate: 60,
    batchSize: 500,
    workerConcurrency: 16,
    dbPoolSize: 100,
  },
};

export function getLoadTestConfig(profile: string = "small"): LoadTestConfig {
  const config = loadTestProfiles[profile];
  if (!config) {
    throw new Error(`Unknown load test profile: ${profile}`);
  }
  return config;
}

export function getDefaultProfile(): string {
  const maxPool = env.DB_POOL_MAX;
  if (maxPool >= 100) return "xlarge";
  if (maxPool >= 50) return "large";
  if (maxPool >= 20) return "medium";
  return "small";
}