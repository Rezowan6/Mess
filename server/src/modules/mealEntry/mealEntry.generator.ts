import { UniqueConstraintError } from "sequelize";
import type { Transaction } from "sequelize";
import type { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import type { MealEntry } from "@/modules/mealEntry/mealEntry.model.js";
import { mealEntryRepository } from "./mealEntry.repository.js";
import type { ICreateMealEntryDto } from "./mealEntry.interface.js";

const MEAL_REQUEST_UNIQUE_INDEX = "meal_entries_tenant_meal_request_unique";
const DEFAULT_BATCH_SIZE = 100;
const MAX_BATCH_SIZE = 500;
const MAX_UNIQUE_CONFLICT_RETRIES = 3;

type MealRequestEntryFields = Pick<
  MealRequest,
  | "id"
  | "tenantId"
  | "mealSessionId"
  | "userId"
  | "date"
  | "breakfast"
  | "lunch"
  | "dinner"
  | "guestMeal"
>;

interface MealEntryGeneratorRepository<
  TEntry extends Pick<MealEntry, "mealRequestId">,
> {
  existsByRequest(input: {
    tenantId: number;
    mealRequestId: number;
    transaction?: Transaction | null;
    lock?: boolean;
  }): Promise<TEntry | null>;
  createWithOptions(
    entry: ICreateMealEntryDto,
    options: { transaction: Transaction | null },
  ): Promise<TEntry>;
  findExistingByRequests(input: {
    tenantId: number;
    mealRequestIds: number[];
    transaction?: Transaction | null;
    lock?: boolean;
  }): Promise<Array<Pick<TEntry, "mealRequestId">>>;
  bulkCreateMealEntries(
    entries: ICreateMealEntryDto[],
    transaction?: Transaction | null,
  ): Promise<TEntry[]>;
}

const isMealRequestUniqueConstraintError = (error: unknown): boolean => {
  if (!(error instanceof UniqueConstraintError)) return false;

  const original = error.original as
    | {
        constraint?: string;
        index?: string;
        sqlMessage?: string;
        message?: string;
      }
    | undefined;
  const constraintName =
    original?.constraint ?? original?.index ?? original?.sqlMessage ?? original?.message;

  if (constraintName?.includes(MEAL_REQUEST_UNIQUE_INDEX)) return true;

  const fields = Object.keys(error.fields ?? {})
    .map((field) =>
      field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
    )
    .sort();

  return (
    fields.length === 2 &&
    fields[0] === "meal_request_id" &&
    fields[1] === "tenant_id"
  );
};

export class MealEntryGenerator<
  TEntry extends Pick<MealEntry, "mealRequestId"> = MealEntry,
> {
  constructor(
    private readonly repository: MealEntryGeneratorRepository<TEntry>,
  ) {}

  async createFromMealRequest(
    request: MealRequest,
    transaction: Transaction | null = null,
  ) {
    return this.createIfMissing(
      {
        tenantId: request.tenantId,
        mealSessionId: request.mealSessionId,
        mealRequestId: request.id,
        userId: request.userId,
        date: request.date,
        breakfast: request.breakfast ?? 0,
        lunch: request.lunch ?? 0,
        dinner: request.dinner ?? 0,
        guestMeal: request.guestMeal ?? 0,
      },
      transaction,
    );
  }

  async createIfMissing(
    entry: ICreateMealEntryDto,
    transaction: Transaction | null = null,
  ) {
    const exists = await this.repository.existsByRequest({
      tenantId: entry.tenantId,
      mealRequestId: entry.mealRequestId,
      transaction,
    });

    if (exists) {
      return exists;
    }

    try {
      return await this.repository.createWithOptions(entry, {
        transaction: transaction ?? null,
      });
    } catch (error) {
      if (!isMealRequestUniqueConstraintError(error)) throw error;

      const racedEntry = await this.repository.existsByRequest({
        tenantId: entry.tenantId,
        mealRequestId: entry.mealRequestId,
        transaction,
        lock: true,
      });
      if (!racedEntry) throw error;
      return racedEntry;
    }
  }

  async bulkCreateFromMealRequests(
    requests: MealRequestEntryFields[],
    transaction: Transaction | null,
    options: { batchSize?: number } = {},
  ) {
    const tenantId = requests[0]?.tenantId;
    if (tenantId === undefined) {
      return { createdCount: 0, skippedCount: 0 };
    }

    if (requests.some((request) => request.tenantId !== tenantId)) {
      throw new Error("Meal entry batch must be scoped to one tenant.");
    }

    const batchSize = options.batchSize ?? DEFAULT_BATCH_SIZE;
    if (
      !Number.isInteger(batchSize) ||
      batchSize < 1 ||
      batchSize > MAX_BATCH_SIZE
    ) {
      throw new Error(
        `Meal entry batch size must be between 1 and ${MAX_BATCH_SIZE}.`,
      );
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (let offset = 0; offset < requests.length; offset += batchSize) {
      const batch = requests.slice(offset, offset + batchSize);
      const uniqueRequests = new Map(
        batch.map((request) => [request.id, request]),
      );
      const existingEntries = await this.repository.findExistingByRequests({
        tenantId,
        mealRequestIds: [...uniqueRequests.keys()],
        transaction,
      });
      const existingRequestIds = new Set(
        existingEntries.map((entry) => entry.mealRequestId),
      );
      let entries = [...uniqueRequests.values()]
        .filter((request) => !existingRequestIds.has(request.id))
        .map((request) => ({
          tenantId: request.tenantId,
          userId: request.userId,
          mealSessionId: request.mealSessionId,
          mealRequestId: request.id,
          date: request.date,
          breakfast: request.breakfast ?? 0,
          lunch: request.lunch ?? 0,
          dinner: request.dinner ?? 0,
          guestMeal: request.guestMeal ?? 0,
        }));
      let insertedInBatch = 0;
      let conflictRetries = 0;

      while (entries.length > 0) {
        try {
          const inserted = await this.repository.bulkCreateMealEntries(
            entries,
            transaction,
          );
          insertedInBatch += inserted.length;
          break;
        } catch (error) {
          if (!isMealRequestUniqueConstraintError(error)) throw error;

          const racedEntries =
            await this.repository.findExistingByRequests({
              tenantId,
              mealRequestIds: entries.map((entry) => entry.mealRequestId),
              transaction,
              lock: true,
            });
          const racedRequestIds = new Set(
            racedEntries.map((entry) => entry.mealRequestId),
          );
          const remainingEntries = entries.filter(
            (entry) => !racedRequestIds.has(entry.mealRequestId),
          );

          if (
            racedRequestIds.size === 0 ||
            remainingEntries.length === entries.length ||
            conflictRetries >= MAX_UNIQUE_CONFLICT_RETRIES
          ) {
            throw error;
          }

          entries = remainingEntries;
          conflictRetries += 1;
        }
      }

      createdCount += insertedInBatch;
      skippedCount += batch.length - insertedInBatch;
    }

    return { createdCount, skippedCount };
  }
}

export const mealEntryGenerator = new MealEntryGenerator(mealEntryRepository);
