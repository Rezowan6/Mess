import { BaseRepository } from "@/common/repo/base.repository.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";
import { getRangeTime } from "@/helpers/getRangeTime.helper.js";
import { User } from "@/models/index.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { getSearchQuery } from "@/utils/string.util.js";
import {
  Attributes,
  col,
  CreationAttributes,
  fn,
  Op,
  Transaction,
} from "sequelize";
import { Egg } from "./egg.model.js";

class EggRepository extends BaseRepository<Egg> {
  constructor() {
    super(Egg);
  }

  async createEgg(
    data: CreationAttributes<Egg>,
    transaction?: Transaction | null,
  ): Promise<Egg> {
    return this.createWithOptions(data, {
      ...(transaction ? { transaction } : {}),
    });
  }

  async getMemberEggs(
    tenantId: number,
    mealSessionId: number,
    memberId: number,
  ): Promise<Egg[]> {
    return this.findAll({
      where: {
        tenantId,
        mealSessionId,
        memberId,
      },
      order: [["eggDate", "DESC"]],
    });
  }

  async getEggSummary(
    tenantId: number,
    mealSessionId: number,
    query: IPaginationQuery,
  ) {
    const search = getSearchQuery(query);

    return this.paginateGrouped(
      {
        where: {
          tenantId,
          mealSessionId,
        },
        attributes: [
          "tenantId",
          "mealSessionId",
          "memberId",
          [fn("SUM", col("quantity")), "quantity"],
        ],
        include: [
          {
            model: User,
            as: "member",
            attributes: ["id", "name", "email", "avatar"],
            required: Boolean(search),
            where: buildSearchCondition(["name", "email"], search),
          },
        ],
        group: ["tenantId", "mealSessionId", "memberId", "member.id"],
        order: [["memberId", "ASC"]],
      },
      query,
    );
  }

  async getTotalEggQuantity(
    tenantId: number,
    mealSessionId: number,
  ): Promise<number> {
    const result = await this.findOneWithOptions({
      where: {
        tenantId,
        mealSessionId,
      },
      attributes: [[fn("SUM", col("quantity")), "totalQuantity"]],
      raw: true,
    });

    return Number((result as any)?.totalQuantity ?? 0);
  }

  async getAllEggs(tenantId: number, mealSessionId: number): Promise<Egg[]> {
    return this.findAll({
      where: {
        tenantId,
        mealSessionId,
      },
      include: [
        {
          model: User,
          as: "member",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
      order: [["eggDate", "DESC"]],
    });
  }

  async getEggByDate(
    tenantId: number,
    mealSessionId: number,
    memberId: number,
    eggDate: Date,
  ): Promise<Egg | null> {
    const { start, end } = getRangeTime(eggDate);

    return this.findOneWithOptions({
      where: {
        tenantId,
        mealSessionId,
        memberId,
        eggDate: {
          [Op.between]: [start, end],
        },
      },
    });
  }

  async existsByMealSession(
    tenantId: number,
    mealSessionId: number,
  ): Promise<boolean> {
    const egg = await this.findOne({
      tenantId,
      mealSessionId,
    });

    return Boolean(egg);
  }

  async updateEgg(
    id: number,
    tenantId: number,
    mealSessionId: number,
    data: Partial<Attributes<Egg>>,
    transaction?: Transaction | null,
  ): Promise<[number]> {
    return this.update(
      {
        id,
        tenantId,
        mealSessionId,
      },
      data,
      {
        ...(transaction ? { transaction } : {}),
      },
    );
  }

  async deleteEgg(
    id: number,
    tenantId: number,
    mealSessionId: number,
    transaction?: Transaction | null,
  ): Promise<number> {
    return this.delete(
      {
        id,
        tenantId,
        mealSessionId,
      },
      {
        ...(transaction ? { transaction } : {}),
      },
    );
  }
}

export const eggRepository = new EggRepository();
