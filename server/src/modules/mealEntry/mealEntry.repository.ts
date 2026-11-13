import { BaseRepository } from "@/common/repo/base.repository.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";
import { getRangeTime } from "@/helpers/getRangeTime.helper.js";
import { MealEntry } from "@/models/index.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { getSearchQuery } from "@/utils/string.util.js";
import { Op, Transaction, col, fn, literal } from "sequelize";
import { ICreateMealEntryDto } from "./mealEntry.interface.js";

export class MealEntryRepository extends BaseRepository<MealEntry> {
  constructor() {
    super(MealEntry);
  }

  async getAllMembersMeals({
    tenantId,
    mealSessionId,
    userId,
    query,
  }: {
    tenantId: number;
    mealSessionId: number;
    userId?: number;
    query: IPaginationQuery;
  }) {
    const where = {
      tenantId,
      mealSessionId,
      ...(userId !== undefined ? { userId } : {}),
    };
    const [page, total] = await Promise.all([
      this.paginate(
        {
          where,
          attributes: [
            "id",
            "mealSessionId",
            "mealRequestId",
            "userId",
            "date",
            "breakfast",
            "lunch",
            "dinner",
            "guestMeal",
          ],
          include: [
            {
              association: "user",
              attributes: ["id", "name", "email", "avatar"],
            },
          ],
          order: [
            ["date", "DESC"],
            ["id", "DESC"],
          ],
        },
        query,
      ),
      this.sumMealQuantity(where, true),
    ]);

    return { ...page, totalMeal: total };
  }

  async existsByRequest({
    tenantId,
    mealRequestId,
    transaction,
    lock = false,
  }: {
    tenantId: number;
    mealRequestId: number;
    transaction?: Transaction | null;
    lock?: boolean;
  }) {
    return this.findOneWithOptions({
      where: {
        tenantId,
        mealRequestId,
      },
      paranoid: false,
      ...(transaction ? { transaction } : {}),
      ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    });
  }

  async findExistingByRequests({
    tenantId,
    mealRequestIds,
    transaction,
    lock = false,
  }: {
    tenantId: number;
    mealRequestIds: number[];
    transaction?: Transaction | null;
    lock?: boolean;
  }) {
    if (mealRequestIds.length === 0) return [];

    return MealEntry.findAll({
      where: {
        tenantId,
        mealRequestId: { [Op.in]: mealRequestIds },
      },
      attributes: ["mealRequestId"],
      paranoid: false,
      ...(transaction ? { transaction } : {}),
      ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
      raw: true,
    });
  }

  async createMealEntry(
    mealEntryData: ICreateMealEntryDto,
    transaction: Transaction | null = null,
  ) {
    return await this.createWithOptions(mealEntryData, {
      transaction: transaction ?? null,
    });
  }

  async bulkCreateMealEntries(
    data: ICreateMealEntryDto[],
    transaction: Transaction | null = null,
  ) {
    return this.bulkCreate(data, {
      transaction: transaction ?? null,
    });
  }

  async getMyMeal({
    tenantId,
    userId,
    mealSessionId,
  }: {
    tenantId: number;
    userId: number;
    mealSessionId: number;
  }): Promise<{
    meals: MealEntry[];
    totalMeal: number;
  }> {
    const meals = await this.findAll({
      where: {
        userId,
        mealSessionId,
        tenantId,
      },
      attributes: [
        "id",
        "date",
        "breakfast",
        "lunch",
        "dinner",
        "guestMeal",
        "createdAt",
      ],
      include: [
        {
          association: "mealSession",
          attributes: ["id", "month", "year", "status"],
        },
      ],
      order: [["date", "DESC"]],
    });

    const totalMeal = await this.sumMealQuantity(
      { userId, mealSessionId, tenantId },
      false,
    );

    return {
      meals,
      totalMeal,
    };
  }

  async getMemberMealSummary({
    tenantId,
    mealSessionId,
    query,
  }: {
    tenantId: number;
    mealSessionId: number;
    query: IPaginationQuery;
  }) {
    const search = getSearchQuery(query);

    const userInclude = {
      association: "user",
      attributes: ["id", "name", "email", "avatar"],
      required: Boolean(search),
      where: buildSearchCondition(["name", "email"], search),
    };

    return this.paginateGrouped(
      {
        where: {
          tenantId,
          mealSessionId,
        },
        attributes: [
          "userId",
          [
            fn("COALESCE", fn("SUM", col("breakfast")), 0),
            "totalBreakfast",
          ],
          [fn("COALESCE", fn("SUM", col("lunch")), 0), "totalLunch"],
          [fn("COALESCE", fn("SUM", col("dinner")), 0), "totalDinner"],
          [
            fn("COALESCE", fn("SUM", col("guest_meal")), 0),
            "totalGuestMeal",
          ],
          [
            fn(
              "SUM",
              literal(
                "COALESCE(breakfast, 0) + COALESCE(lunch, 0) + COALESCE(dinner, 0)",
              ),
            ),
            "totalMeals",
          ],
          [
            fn(
              "SUM",
              literal(
                "COALESCE(breakfast, 0) + COALESCE(lunch, 0) + COALESCE(dinner, 0) + COALESCE(guest_meal, 0)",
              ),
            ),
            "grandTotalMeals",
          ],
        ],
        include: [userInclude],
        group: ["userId", "user.id", "user.name", "user.email", "user.avatar"],
        order: [["userId", "ASC"]],
      },
      query,
    );
  }

  async todayMealEntries(
    {
      tenantId,
      date,
      query,
    }: { tenantId: number; date: Date; query: IPaginationQuery },
    transaction: Transaction | null = null,
  ) {
    const { start, end } = getRangeTime(date);
    const where = {
      tenantId,
      date: {
        [Op.between]: [start, end],
      },
    };
    const [page, summary] = await Promise.all([
      this.paginate(
        {
          where,
          attributes: [
            "id",
            "date",
            "breakfast",
            "lunch",
            "dinner",
            "guestMeal",
            "createdAt",
          ],
          include: [
            {
              association: "user",
              attributes: ["id", "name", "avatar", "email"],
            },
            {
              association: "mealSession",
              attributes: ["id", "month", "year", "status"],
            },
            {
              association: "mealRequest",
              attributes: ["id", "status"],
            },
          ],
          order: [["createdAt", "ASC"]],
          ...(transaction ? { transaction } : {}),
        },
        query,
      ),
      MealEntry.findOne({
        where,
        attributes: [
          [fn("COALESCE", fn("SUM", col("breakfast")), 0), "breakfast"],
          [fn("COALESCE", fn("SUM", col("lunch")), 0), "lunch"],
          [fn("COALESCE", fn("SUM", col("dinner")), 0), "dinner"],
          [fn("COALESCE", fn("SUM", col("guest_meal")), 0), "guestMeal"],
          [fn("COUNT", col("id")), "memberCount"],
        ],
        ...(transaction ? { transaction } : {}),
      }),
    ]);

    const breakfast = Number(summary?.get("breakfast") ?? 0);
    const lunch = Number(summary?.get("lunch") ?? 0);
    const dinner = Number(summary?.get("dinner") ?? 0);
    const guest = Number(summary?.get("guestMeal") ?? 0);

    return {
      ...page,
      summary: {
        breakfast,
        lunch,
        dinner,
        guest,
        totalMeal: breakfast + lunch + dinner + guest,
      },
      memberCount: Number(summary?.get("memberCount") ?? 0),
    };
  }

  async getMemberSummary(
    tenantId: number,
    mealSessionId: number,
    query: IPaginationQuery,
  ) {
    return this.paginateGrouped(
      {
        where: { tenantId, mealSessionId },
        attributes: [
          "userId",
          [
            fn("COALESCE", fn("SUM", col("breakfast")), 0),
            "totalBreakfast",
          ],
          [fn("COALESCE", fn("SUM", col("lunch")), 0), "totalLunch"],
          [fn("COALESCE", fn("SUM", col("dinner")), 0), "totalDinner"],
          [
            fn("COALESCE", fn("SUM", col("guest_meal")), 0),
            "totalGuestMeal",
          ],
          [
            fn(
              "SUM",
              literal(
                "COALESCE(breakfast, 0) + COALESCE(lunch, 0) + COALESCE(dinner, 0) + COALESCE(guest_meal, 0)",
              ),
            ),
            "totalMeal",
          ],
        ],
        include: [
          {
            association: "user",
            attributes: ["id", "name", "email", "avatar"],
          },
        ],
        group: [
          "userId",
          "user.id",
          "user.name",
          "user.email",
          "user.avatar",
        ],
        order: [["userId", "ASC"]],
      },
      query,
    );
  }

  private async sumMealQuantity(
    where: { tenantId: number; mealSessionId: number; userId?: number },
    includeGuestMeal: boolean,
  ) {
    const expression = includeGuestMeal
      ? "COALESCE(breakfast, 0) + COALESCE(lunch, 0) + COALESCE(dinner, 0) + COALESCE(guest_meal, 0)"
      : "COALESCE(breakfast, 0) + COALESCE(lunch, 0) + COALESCE(dinner, 0)";
    const summary = await MealEntry.findOne({
      where,
      attributes: [[fn("SUM", literal(expression)), "totalMeal"]],
    });

    return Number(summary?.get("totalMeal") ?? 0);
  }
}

export const mealEntryRepository = new MealEntryRepository();
