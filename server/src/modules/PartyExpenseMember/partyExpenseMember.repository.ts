import { BaseRepository } from "@/common/repo/base.repository.js";
import { PartyExpenseMember } from "@/models/index.js";

export class PartyExpenseMemberRepository extends BaseRepository<PartyExpenseMember> {
  constructor() {
    super(PartyExpenseMember);
  }

  async getByPartyExpenseId(partyExpenseId: number) {
    return this.findAll({
      where: { partyExpenseId },
      attributes: ["id", "partyExpenseId", "memberId", "amount"],
      include: [
        {
          association: "member",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
      order: [["id", "ASC"]],
    });
  }

  async getMemberPartyExpenseTotals(
    tenantId: number,
    mealSessionId: number,
  ): Promise<{ memberId: number; totalPartyCost: number }[]> {
    return (await this.findAll({
      attributes: [
        "memberId",
        [
          this.model.sequelize!.fn(
            "SUM",
            this.model.sequelize!.col("PartyExpenseMember.amount"),
          ),
          "totalPartyCost",
        ],
      ],

      include: [
        {
          association: "partyExpense",
          attributes: [],
          required: true,
          where: {
            tenantId,
            mealSessionId,
          },
        },
      ],

      group: ["memberId"],
      raw: true,
    })) as unknown as { memberId: number; totalPartyCost: number }[];
  }
}

export const partyExpenseMemberRepository = new PartyExpenseMemberRepository();
