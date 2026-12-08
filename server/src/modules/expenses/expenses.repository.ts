import { BaseRepository } from "@/common/repo/base.repository.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";
import { getRangeTime } from "@/helpers/getRangeTime.helper.js";
import { Expenses } from "@/models/index.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { getSearchQuery } from "@/utils/string.util.js";
import { Op, col, fn, Transaction } from "sequelize";

class ExpensesRepository extends BaseRepository<Expenses> {
  constructor() {
    super(Expenses);
  }

  async todayExpensesCount({
    tenantId,
    expenseDate,
    mealSessionId,
    transaction,
  }: {
    tenantId: number;
    expenseDate: Date;
    mealSessionId: number;
    transaction?: Transaction | null;
  }) {
    const { start, end } = getRangeTime(expenseDate);

    return await this.count({
      where: {
        tenantId,
        mealSessionId,
        expenseDate: { [Op.between]: [start, end] },
      },
      ...(transaction ? { transaction } : {}),
    });
  }

  async getAll(
    tenantId: number,
    mealSessionId: number,
    query: IPaginationQuery,
  ) {
    const search = getSearchQuery(query);
    return await this.paginate(
      {
        where: {
          tenantId,
          mealSessionId,
          ...buildSearchCondition(["signature", "expenseDate", "category"], search),
        },
        include: [
          {
            association: "creator",
            attributes: ["id", "name", "email", "avatar"],
          },
          {
            association: "mealSession",
            attributes: ["id", "month", "year", "status"],
          },
        ],
        order: [["expenseDate", "DESC"]],
      },
      query,
    );
  }

  async getById(
    id: number,
    tenantId: number,
    mealSessionId: number,
    transaction?: Transaction | null,
  ) {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
        mealSessionId,
      },

      include: [
        {
          association: "creator",
          attributes: ["id", "name", "email", "avatar"],
        },
        {
          association: "mealSession",
          attributes: ["id", "month", "year", "status"],
        },
      ],
      ...(transaction ? { transaction } : {}),
    });
  }

  async getTotalExpenseByMealSession(tenantId: number, mealSessionId: number) {
    return this.sum("amount", {
      where: {
        tenantId,
        mealSessionId,
      },
    });
  }

  async getExpenseCountByMealSession(tenantId: number, mealSessionId: number) {
    return this.count({
      where: {
        tenantId,
        mealSessionId,
      },
    });
  }

  async getCategoryWiseExpense(tenantId: number, mealSessionId: number) {
    return this.findAll({
      where: { tenantId, mealSessionId },
      attributes: ["category", [fn("SUM", col("amount")), "totalAmount"]],
      group: ["category"],

      raw: true,
    });
  }
}

export const expensesRepository = new ExpensesRepository();
