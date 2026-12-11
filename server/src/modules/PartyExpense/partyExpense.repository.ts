import { BaseRepository } from "@/common/repo/base.repository.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";
import { sequelize } from "@/configs/index.js";
import { PartyExpense } from "@/models/index.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";

export class PartyExpenseRepository extends BaseRepository<PartyExpense> {
  constructor() {
    super(PartyExpense);
  }

  async getAll(
    tenantId: number,
    mealSessionId: number,
    query: IPaginationQuery,
  ) {
    return await this.paginate(
      {
        attributes: {
          include: [
            [
              sequelize.literal(`(
            SELECT COUNT(*)
            FROM party_expense_members AS pem
            WHERE pem.party_expense_id = PartyExpense.id
              AND pem.deleted_at IS NULL
          )`),
              "totalMembers",
            ],
          ],
        },

        where: {
          tenantId,
          mealSessionId,
          ...buildSearchCondition(["description", "date"], query.search),
        },

        include: [
          {
            association: "mealSession",
            attributes: ["id", "month", "year", "status"],
          },
        ],

        order: [["date", "DESC"]],
      },
      query,
    );
  }
  async getTotalPartyExpense(tenantId: number, mealSessionId: number) {
    return await this.sum("amount", {
      where: {
        tenantId,
        mealSessionId,
      },
    });
  }
}

export const partyExpenseRepository = new PartyExpenseRepository();
