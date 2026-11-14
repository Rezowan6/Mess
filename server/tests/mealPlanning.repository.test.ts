import assert from "node:assert/strict";
import test from "node:test";
import { Op } from "sequelize";

import { MealRequest } from "../src/models/index.js";
import { mealRequestRepository } from "../src/modules/mealRequest/mealRequest.repository.js";

type FindOne = typeof MealRequest.findOne;
type FindAll = typeof MealRequest.findAll;

const createRequest = (userId: number) =>
  ({
    userId,
    date: new Date("2026-11-14T00:00:00.000Z"),
    status: "pending",
    updatedAt: new Date("2026-11-14T01:00:00.000Z"),
    createdAt: new Date("2026-11-14T00:00:00.000Z"),
    breakfast: 1,
    requester: {
      id: userId,
      name: `Member ${userId}`,
      avatar: null,
    },
  }) as unknown as MealRequest;

test("daily planning summary maps database aggregate values", async () => {
  const originalFindOne = MealRequest.findOne;
  let receivedOptions: unknown;

  MealRequest.findOne = (async (options: unknown) => {
    receivedOptions = options;
    return {
      get: (key: string) =>
        ({ breakfast: "2.5", lunch: "3", dinner: "4", guestMeal: "1" })[
          key as "breakfast" | "lunch" | "dinner" | "guestMeal"
        ],
    } as unknown as MealRequest;
  }) as FindOne;

  try {
    const summary = await mealRequestRepository.getDailyPlanningSummary({
      tenantId: 7,
      mealSessionId: 9,
      date: new Date("2026-11-14T12:00:00.000Z"),
    });

    assert.deepEqual(summary, {
      breakfast: 2.5,
      lunch: 3,
      dinner: 4,
      guestMeal: 1,
      totalMeals: 10.5,
    });
    assert.deepEqual(
      (receivedOptions as { where: Record<string, unknown> }).where.tenantId,
      7,
    );
    assert.deepEqual(
      (receivedOptions as { where: Record<string, unknown> }).where
        .mealSessionId,
      9,
    );
  } finally {
    MealRequest.findOne = originalFindOne;
  }
});

test("daily planning member pages use a scoped cursor and bounded query", async () => {
  const originalFindAll = MealRequest.findAll;
  let receivedOptions: unknown;
  const requests = Array.from({ length: 101 }, (_, index) =>
    createRequest(index + 101),
  );

  MealRequest.findAll = (async (options: unknown) => {
    receivedOptions = options;
    return requests;
  }) as FindAll;

  try {
    const page = await mealRequestRepository.getDailyPlanningMemberPage({
      tenantId: 7,
      mealSessionId: 9,
      date: new Date("2026-11-14T12:00:00.000Z"),
      meal: "breakfast",
      cursor: 100,
      limit: 100,
    });

    assert.equal(page.members.length, 100);
    assert.equal(page.members[0]?.userId, 101);
    assert.equal(page.members.at(-1)?.userId, 200);
    assert.equal(page.nextCursor, 200);

    const options = receivedOptions as {
      where: Record<string | symbol, unknown>;
      limit: number;
    };
    assert.equal(options.limit, 101);
    assert.equal(options.where.tenantId, 7);
    assert.equal(options.where.mealSessionId, 9);
    assert.deepEqual(options.where.userId, { [Op.gt]: 100 });
    assert.deepEqual(options.where.breakfast, { [Op.gt]: 0 });
    assert.ok(options.where.date);
  } finally {
    MealRequest.findAll = originalFindAll;
  }
});
