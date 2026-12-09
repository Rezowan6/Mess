import assert from "node:assert/strict";
import test from "node:test";
import { UniqueConstraintError } from "sequelize";
import type { Transaction } from "sequelize";

const testEnvironment: Record<string, string> = {
  NODE_ENV: "test",
  APP_URL: "http://localhost",
  APP_TIMEZONE: "Asia/Dhaka",
  DB_NAME: "test",
  DB_USER: "test",
  DB_PASS: "test",
  DB_HOST: "localhost",
  DB_PORT: "3306",
  DB_CA: "test",
  PORT: "3000",
  ACCESS_TOKEN_SECRET: "test-access-token-secret-32-bytes-minimum",
  ACCESS_TOKEN_EXPIRE: "1h",
  REFRESH_TOKEN_SECRET: "test-refresh-token-secret-32-bytes-minimum",
  REFRESH_TOKEN_EXPIRE: "1h",
  VERIFY_TOKEN_SECRET: "test-verification-token-secret-32-bytes-min",
  VERIFY_TOKEN_EXPIRE: "1h",
  FRONTEND_URL: "http://localhost",
  EMAIL_SECRET: "test",
  SMTP_HOST: "localhost",
  SMTP_PORT: "25",
  SMTP_EMAIL: "test@example.com",
  SMTP_PASS: "test",
  RESEND_API_KEY: "test",
  EMAIL_FROM: "test@example.com",
  BKASH_USERNAME: "test",
  BKASH_PASSWORD: "test",
  BKASH_APP_KEY: "test",
  BKASH_APP_SECRET: "test",
  CLOUDINARY_CLOUD_NAME: "test",
  CLOUDINARY_API_KEY: "test",
  CLOUDINARY_API_SECRET: "test",
  ACCOUNT_ENCRYPTION_KEY: "test",
  PUSH_ENABLED: "false",
};

for (const [key, value] of Object.entries(testEnvironment)) {
  process.env[key] = value;
}

const { MealEntryGenerator } =
  await import("../src/modules/mealEntry/mealEntry.generator.js");

interface FakeEntry {
  mealRequestId: number;
  tenantId: number;
  mealSessionId: number;
  userId: number;
  date: Date;
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
}

interface MealRequestInput {
  id: number;
  tenantId: number;
  mealSessionId: number;
  userId: number;
  date: Date;
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
}

type MealEntryInput = Omit<MealRequestInput, "id"> & { mealRequestId: number };

class FakeMealEntryRepository {
  entries = new Map<string, FakeEntry>();
  bulkSizes: number[] = [];
  existingLookups = 0;
  transactionReferences: unknown[] = [];
  beforeNextBulk?: () => void;
  failNextBulk?: Error;

  async existsByRequest({
    tenantId,
    mealRequestId,
  }: {
    tenantId: number;
    mealRequestId: number;
  }) {
    return this.entries.get(`${tenantId}:${mealRequestId}`) ?? null;
  }

  async createWithOptions(entry: MealEntryInput) {
    const stored = { ...entry };
    this.entries.set(`${entry.tenantId}:${entry.mealRequestId}`, stored);
    return stored;
  }

  async findExistingByRequests({
    tenantId,
    mealRequestIds,
    transaction,
  }: {
    tenantId: number;
    mealRequestIds: number[];
    transaction?: unknown;
  }) {
    this.existingLookups += 1;
    this.transactionReferences.push(transaction);
    return mealRequestIds
      .map((id) => this.entries.get(`${tenantId}:${id}`))
      .filter((entry): entry is FakeEntry => entry !== undefined)
      .map(({ mealRequestId }) => ({ mealRequestId }));
  }

  async bulkCreateMealEntries(
    entries: MealEntryInput[],
    transaction?: unknown,
  ) {
    this.transactionReferences.push(transaction);
    this.bulkSizes.push(entries.length);
    await new Promise<void>((resolve) => setImmediate(resolve));
    this.beforeNextBulk?.();
    this.beforeNextBulk = undefined;

    if (this.failNextBulk) {
      const error = this.failNextBulk;
      this.failNextBulk = undefined;
      throw error;
    }

    const duplicate = entries.find((entry) =>
      this.entries.has(`${entry.tenantId}:${entry.mealRequestId}`),
    );
    if (duplicate) {
      throw new UniqueConstraintError({
        fields: {
          tenant_id: String(duplicate.tenantId),
          meal_request_id: String(duplicate.mealRequestId),
        },
      });
    }

    return entries.map((entry) => {
      const stored = { ...entry };
      this.entries.set(`${entry.tenantId}:${entry.mealRequestId}`, stored);
      return stored;
    });
  }
}

const createRequest = (
  id: number,
  overrides: Partial<MealRequestInput> = {},
): MealRequestInput => ({
  id,
  tenantId: 7,
  mealSessionId: 4,
  userId: 11,
  date: new Date("2026-11-13T00:00:00.000Z"),
  breakfast: 1,
  lunch: 0.5,
  dinner: 0,
  guestMeal: 0,
  ...overrides,
});

const toEntry = (request: MealRequestInput): MealEntryInput => ({
  tenantId: request.tenantId,
  mealSessionId: request.mealSessionId,
  mealRequestId: request.id,
  userId: request.userId,
  date: request.date,
  breakfast: request.breakfast,
  lunch: request.lunch,
  dinner: request.dinner,
  guestMeal: request.guestMeal,
});

test("bulk creation bounds writes and preserves requested meal quantities", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);
  const requests = Array.from({ length: 1_050 }, (_, index) =>
    createRequest(index + 1, {
      breakfast: index % 2,
      lunch: 0.5,
      dinner: 1,
    }),
  );

  const result = await generator.bulkCreateFromMealRequests(requests, null, {
    batchSize: 100,
  });

  assert.deepEqual(result, { createdCount: 1_050, skippedCount: 0 });
  assert.equal(repository.entries.size, 1_050);
  assert.equal(Math.max(...repository.bulkSizes), 100);
  assert.equal(repository.existingLookups, 11);
  assert.equal(repository.entries.get("7:2")?.breakfast, requests[1].breakfast);
  assert.equal(repository.entries.get("7:2")?.lunch, requests[1].lunch);
  assert.equal(repository.entries.get("7:2")?.dinner, requests[1].dinner);
});

test("duplicate request IDs and existing entries count as skipped", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);
  const existing = createRequest(2);
  repository.entries.set("7:2", toEntry(existing));

  const result = await generator.bulkCreateFromMealRequests(
    [createRequest(1), createRequest(1), existing, createRequest(3)],
    null,
    { batchSize: 2 },
  );

  assert.deepEqual(result, { createdCount: 2, skippedCount: 2 });
  assert.equal(repository.entries.size, 3);
});

test("concurrent batches converge on one entry per tenant and request", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);
  const firstBatch = [createRequest(1), createRequest(2)];
  const secondBatch = [createRequest(1), createRequest(3)];

  const [firstResult, secondResult] = await Promise.all([
    generator.bulkCreateFromMealRequests(firstBatch, null),
    generator.bulkCreateFromMealRequests(secondBatch, null),
  ]);

  assert.deepEqual(firstResult, { createdCount: 2, skippedCount: 0 });
  assert.deepEqual(secondResult, { createdCount: 1, skippedCount: 1 });
  assert.equal(repository.entries.size, 3);

  const otherTenantResult = await generator.bulkCreateFromMealRequests(
    [createRequest(1, { tenantId: 8 })],
    null,
  );
  assert.deepEqual(otherTenantResult, { createdCount: 1, skippedCount: 0 });
  assert.equal(repository.entries.size, 4);
});

test("request-key unique conflicts are skipped but other errors propagate", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);
  const racedRequest = createRequest(9);
  repository.beforeNextBulk = () => {
    repository.entries.set("7:9", toEntry(racedRequest));
  };

  const result = await generator.bulkCreateFromMealRequests(
    [racedRequest, createRequest(10)],
    null,
  );
  assert.deepEqual(result, { createdCount: 1, skippedCount: 1 });

  const unrelatedUniqueError = new UniqueConstraintError({
    fields: {
      tenant_id: "7",
      meal_session_id: "4",
      user_id: "11",
      date: "2026-11-13",
    },
  });
  repository.failNextBulk = unrelatedUniqueError;
  await assert.rejects(
    generator.bulkCreateFromMealRequests([createRequest(11)], null),
    (error) => error === unrelatedUniqueError,
  );
});

test("failed writes leave no partial entries, preserve the transaction, and allow retry", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);
  const transaction = { id: "caller-transaction" } as unknown as Transaction;
  const request = createRequest(12);
  const writeError = new Error("insert failed");
  repository.failNextBulk = writeError;

  await assert.rejects(
    generator.bulkCreateFromMealRequests([request], transaction as Transaction),
    (error) => error === writeError,
  );
  assert.equal(repository.entries.size, 0);
  assert.ok(
    repository.transactionReferences.every((ref) => ref === transaction),
  );

  const retried = await generator.bulkCreateFromMealRequests(
    [request],
    transaction,
  );
  const repeated = await generator.bulkCreateFromMealRequests(
    [request],
    transaction,
  );

  assert.deepEqual(retried, { createdCount: 1, skippedCount: 0 });
  assert.deepEqual(repeated, { createdCount: 0, skippedCount: 1 });
});

test("mixed-tenant batches are rejected before writes", async () => {
  const repository = new FakeMealEntryRepository();
  const generator = new MealEntryGenerator(repository);

  await assert.rejects(
    generator.bulkCreateFromMealRequests(
      [createRequest(1), createRequest(2, { tenantId: 8 })],
      null,
    ),
    /one tenant/,
  );
  assert.equal(repository.bulkSizes.length, 0);
});
