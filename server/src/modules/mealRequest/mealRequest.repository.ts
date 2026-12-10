import { BaseRepository } from "@/common/repo/base.repository.js";
import { appTime } from "@/configs/time.js";
import { getRangeTime } from "@/helpers/getRangeTime.helper.js";
import { MealRequest } from "@/models/index.js";
import { ApiError } from "@/utils/ApiError.js";
import { Op, Transaction, WhereOptions, col, fn, literal } from "sequelize";
import { IRejectReq, MealRequestStatus } from "./mealRequest.interface.js";
import type {
  IMealMemberCounts,
  IMealPlanningMember,
  IMealPlanningSummary,
  MealPlanningMeal,
} from "../mealPlanning/mealPlanning.interface.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";

type DailyPlanningRequest = MealRequest & {
  requester: {
    id: number;
    name: string;
    avatar: string | null;
  };
};

class MealRequestRepository extends BaseRepository<MealRequest> {
  constructor() {
    super(MealRequest);
  }
  async findPendingByDate({
    tenantId,
    mealSessionId,
    date,
    transaction = null,
    lock = false,
    limit,
  }: {
    tenantId: number;
    mealSessionId: number;
    date: Date;
    transaction?: Transaction | null;
    lock?: boolean;
    limit: number;
  }) {
    const { start, end } = getRangeTime(date);

    return this.findAllWithOptions({
      where: {
        tenantId,
        mealSessionId,
        date: {
          [Op.between]: [start, end],
        },
        status: MealRequestStatus.PENDING,
      },
      order: [["id", "ASC"]],
      limit,
      transaction,
      ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    });
  }

  async getExistingRequestsInRange(
    {
      tenantId,
      mealSessionId,
      userId,
      fromDate,
      toDate,
    }: {
      tenantId: number;
      mealSessionId: number;
      userId: number;
      fromDate: Date;
      toDate: Date;
    },
    transaction: Transaction | null = null,
  ): Promise<MealRequest[]> {
    const startDate = appTime(fromDate).startOf("day").toDate();
    const endDate = appTime(toDate).endOf("day").toDate();

    return this.findAllWithOptions({
      where: {
        tenantId,
        mealSessionId,
        userId,
        date: {
          [Op.between]: [startDate, endDate],
        },
      },

      transaction: transaction ?? null,
    });
  }

  async findTodayRequest({
    tenantId,
    userId,
    date,
    mealSessionId,
    transaction = null,
  }: {
    tenantId: number;
    userId: number;
    date: Date;
    mealSessionId: number;
    transaction?: Transaction | null;
  }): Promise<MealRequest | null> {
    const { start, end } = getRangeTime(date);

    return this.findOneWithOptions({
      where: {
        tenantId,
        userId,
        mealSessionId,
        date: {
          [Op.between]: [start, end],
        },
      },
      transaction,
    });
  }

  async getDailyPlanningSummary({
    tenantId,
    mealSessionId,
    date,
  }: {
    tenantId: number;
    mealSessionId: number;
    date: Date;
  }): Promise<IMealPlanningSummary & { memberCounts: IMealMemberCounts }> {
    const { start, end } = getRangeTime(date);

    // Column names are hardcoded constants, never user input
    const countMembers = (column: string) =>
      fn(
        "COUNT",
        fn("DISTINCT", literal(`CASE WHEN ${column} > 0 THEN user_id END`)),
      );

    const result = await MealRequest.findOne({
      where: {
        tenantId,
        mealSessionId,
        status: MealRequestStatus.PENDING,
        date: { [Op.between]: [start, end] },
      },
      attributes: [
        [fn("COALESCE", fn("SUM", col("breakfast")), 0), "breakfast"],
        [fn("COALESCE", fn("SUM", col("lunch")), 0), "lunch"],
        [fn("COALESCE", fn("SUM", col("dinner")), 0), "dinner"],
        [fn("COALESCE", fn("SUM", col("guest_meal")), 0), "guestMeal"],
        [countMembers("breakfast"), "breakfastMembers"],
        [countMembers("lunch"), "lunchMembers"],
        [countMembers("dinner"), "dinnerMembers"],
        [countMembers("guest_meal"), "guestMealMembers"],
      ],
    });

    const read = (key: string) => Number(result?.get(key) ?? 0);

    const breakfast = read("breakfast");
    const lunch = read("lunch");
    const dinner = read("dinner");
    const guestMeal = read("guestMeal");

    return {
      breakfast,
      lunch,
      dinner,
      guestMeal,
      totalMeals: breakfast + lunch + dinner + guestMeal,
      memberCounts: {
        breakfast: read("breakfastMembers"),
        lunch: read("lunchMembers"),
        dinner: read("dinnerMembers"),
        guestMeal: read("guestMealMembers"),
      },
    };
  }

  async getDailyPlanningMemberPage({
    tenantId,
    mealSessionId,
    date,
    meal,
    limit,
    cursor,
    search,
  }: {
    tenantId: number;
    mealSessionId: number;
    date: Date;
    meal: MealPlanningMeal;
    limit: number;
    cursor?: number;
    search?: string;
  }): Promise<{
    members: IMealPlanningMember[];
    nextCursor: number | null;
  }> {
    const { start, end } = getRangeTime(date);

    const normalizedSearch = search?.trim();

    const requesterWhere = normalizedSearch
      ? (buildSearchCondition(["name"], normalizedSearch) as WhereOptions)
      : undefined;

    const requests = (await MealRequest.findAll({
      where: {
        tenantId,
        mealSessionId,
        status: MealRequestStatus.PENDING,
        date: {
          [Op.between]: [start, end],
        },
        [meal]: {
          [Op.gt]: 0,
        },
        ...(cursor !== undefined
          ? {
              userId: {
                [Op.gt]: cursor,
              },
            }
          : {}),
      },

      attributes: ["userId", "date", "status", "updatedAt", "createdAt", meal],

      include: [
        {
          association: "requester",
          attributes: ["id", "name", "avatar"],
          required: true,
          ...(requesterWhere ? { where: requesterWhere } : {}),
        },
      ],

      order: [["userId", "ASC"]],

      limit: limit + 1,
    })) as unknown as DailyPlanningRequest[];

    const hasMore = requests.length > limit;

    const page = hasMore ? requests.slice(0, limit) : requests;

    const lastMember = page.at(-1);

    return {
      members: page.map((request) => ({
        userId: request.userId,
        date: request.date,
        status: request.status,
        updatedAt: request.updatedAt,
        createdAt: request.createdAt,
        memberName: request.requester.name,
        avatar: request.requester.avatar,
        meal: Number(request[meal] ?? 0),
      })),

      nextCursor: hasMore && lastMember ? lastMember.userId : null,
    };
  }

  async existsByDate({
    tenantId,
    mealSessionId,
    userId,
    date,
  }: {
    tenantId: number;
    mealSessionId: number;
    userId: number;
    date: Date;
  }) {
    const { start, end } = getRangeTime(date);
    const result = await MealRequest.findOne({
      where: {
        tenantId,
        mealSessionId,
        userId,
        date: { [Op.between]: [start, end] },
      },
    });

    return !!result;
  }

  async hasPendingRequests(
    tenantId: number,
    mealSessionId: number,
  ): Promise<boolean> {
    const request = await this.findOne({
      tenantId,
      mealSessionId,
      status: MealRequestStatus.PENDING,
    });

    return Boolean(request);
  }

  async findByDate({
    tenantId,
    userId,
    date,
    mealSessionId,
  }: {
    tenantId: number;
    userId: number;
    date: Date;
    mealSessionId?: number;
  }): Promise<MealRequest | null> {
    const { start, end } = getRangeTime(date);

    return await this.findOneWithOptions({
      where: {
        tenantId,
        userId,

        ...(mealSessionId !== undefined && {
          mealSessionId,
        }),

        date: {
          [Op.between]: [start, end],
        },
      },
    });
  }

  async getPendingRequestsByTenantId(
    tenantId: number,
    mealSessionId: number,
  ): Promise<MealRequest[]> {
    return await this.findAll({
      where: { tenantId, mealSessionId, status: MealRequestStatus.PENDING },
      include: [
        {
          association: "requester",
          attributes: ["id", "name", "email", "avatar"],
        },
        {
          association: "mealSession",
          attributes: ["id", "month", "year", "status"],
        },
      ],
      order: [["date", "ASC"]],
    });
  }

  async getMyPendingReq(
    tenantId: number,
    mealSessionId: number,
    userId: number,
  ): Promise<MealRequest[]> {
    return await this.findAll({
      where: {
        tenantId,
        mealSessionId,
        userId,
        status: MealRequestStatus.PENDING,
      },
      include: [
        {
          association: "requester",
          attributes: ["id", "name", "email", "avatar"],
        },
        {
          association: "mealSession",
          attributes: ["id", "month", "year", "status"],
        },
      ],
      order: [["date", "ASC"]],
    });
  }

  async getPendingRequestsByDate(
    {
      tenantId,
      mealSessionId,
      date,
    }: { tenantId: number; mealSessionId: number; date: Date },
    transaction: Transaction | null = null,
  ): Promise<any> {
    const { start, end } = getRangeTime(date);

    return (await this.findAllWithOptions({
      where: {
        tenantId,
        mealSessionId,
        date: {
          [Op.between]: [start, end],
        },
        status: MealRequestStatus.PENDING,
      },
      include: [
        {
          association: "requester",
          attributes: ["id", "name", "avatar"],
          required: true,
        },
      ],
      transaction: transaction ?? null,
      order: [["userId", "ASC"]],
    })) as unknown as any[];
  }

  async getRejectMealReq({ tenantId, mealSessionId }: IRejectReq) {
    return await this.findAll({
      where: { tenantId, mealSessionId, status: MealRequestStatus.REJECTED },
    });
  }

  async findPendingRequestForUpdate(
    {
      id,
      tenantId,
      mealSessionId,
    }: { id: number; tenantId: number; mealSessionId: number },
    transaction: Transaction,
  ): Promise<MealRequest | null> {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
        mealSessionId,
        status: MealRequestStatus.PENDING,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findRequestForUpdate(
    {
      id,
      tenantId,
      mealSessionId,
    }: { id: number; tenantId: number; mealSessionId: number },
    transaction: Transaction,
  ): Promise<MealRequest | null> {
    return this.findOneWithOptions({
      where: { id, tenantId, mealSessionId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async approvePendingRequestsByIds(
    {
      tenantId,
      mealSessionId,
      requestIds,
      managerId,
      approvedAt,
    }: {
      tenantId: number;
      mealSessionId: number;
      requestIds: number[];
      managerId: number | null;
      approvedAt: Date;
    },
    transaction: Transaction,
  ): Promise<[affectedCount: number]> {
    if (requestIds.length === 0) return [0];

    return this.update(
      {
        tenantId,
        mealSessionId,
        id: { [Op.in]: requestIds },
        status: MealRequestStatus.PENDING,
      },
      {
        status: MealRequestStatus.APPROVED,
        ...(managerId !== null ? { approvedBy: managerId } : {}),
        approvedAt,
      },
      { transaction },
    );
  }

  async rejectPendingRequest(
    {
      id,
      tenantId,
      mealSessionId,
      managerId,
      rejectedAt,
    }: {
      id: number;
      tenantId: number;
      mealSessionId: number;
      managerId: number;
      rejectedAt: Date;
    },
    transaction: Transaction,
  ): Promise<[affectedCount: number]> {
    return this.update(
      {
        id,
        tenantId,
        mealSessionId,
        status: MealRequestStatus.PENDING,
      },
      {
        status: MealRequestStatus.REJECTED,
        rejectedBy: managerId,
        rejectedAt,
      },
      { transaction },
    );
  }

  async findOneByDate({
    tenantId,
    userId,
    date,
    mealSessionId,
    transaction = null,
  }: {
    tenantId: number;
    userId: number;
    date: Date;
    mealSessionId: number;
    transaction?: Transaction | null;
  }) {
    const { start, end } = getRangeTime(date);

    return await this.findOneWithOptions({
      where: {
        tenantId,
        userId,
        mealSessionId,
        date: {
          [Op.between]: [start, end],
        },
      },
      transaction,
    });
  }

  async findOneByDateAndId({
    id,
    tenantId,
    userId,
    date,
    mealSessionId,
  }: {
    id: number;
    tenantId: number;
    userId: number;
    date: Date;
    mealSessionId: number;
    transaction?: Transaction | null;
  }) {
    const { start, end } = getRangeTime(date);

    return await this.findOneWithOptions({
      where: {
        id,
        tenantId,
        userId,
        mealSessionId,
        date: {
          [Op.between]: [start, end],
        },
      },
    });
  }

  async updateById(
    id: number,
    data: any,
    transaction: Transaction | null = null,
  ) {
    const [affectedRows] = await this.update({ id }, data, {
      transaction: transaction ?? null,
    });

    if (!affectedRows) {
      throw new ApiError(404, "Meal request not found.");
    }

    return await this.findByIdWithOptions(id, { transaction });
  }
}

export const mealRequestRepository = new MealRequestRepository();
