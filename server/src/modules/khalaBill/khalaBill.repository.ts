import { BaseRepository } from "@/common/repo/base.repository.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";
import { getSearchQuery } from "@/utils/string.util.js";
import { col, Op, Transaction, where } from "sequelize";
import { IGetBYIdKhalaBill, IGetKhalaBills } from "./khalaBill.interface.js";
import { KhalaBill } from "./khalaBill.model.js";

class KhalaBillRepository extends BaseRepository<KhalaBill> {
  constructor() {
    super(KhalaBill);
  }

  async getMemberKhalaBills({ tenantId, month, year, query }: IGetKhalaBills) {
    const search = getSearchQuery(query);

    return this.paginate(
      {
        where: { tenantId, month, year },
        include: [
          {
            association: "member",
            attributes: ["id", "name", "avatar", "email"],
            required: Boolean(search),
            where: buildSearchCondition(["name", "email"], search),
          },
          {
            association: "creator",
            attributes: ["id", "name", "avatar", "email"],
          },
        ],
        order: [["userId", "ASC"]],
      },
      query,
    );
  }

  async getByIdMemberKhalaBill({ tenantId, userId, year }: IGetBYIdKhalaBill) {
    return this.findAll({
      where: { tenantId, userId, year },
      include: [
        {
          association: "member",
          attributes: ["id", "name", "avatar", "email"],
        },
        {
          association: "creator",
          attributes: ["id", "name", "avatar", "email"],
        },
      ],
      order: [["month", "DESC"]],
    });
  }

  async findByIdIncludingDeleted(
    { id, tenantId }: { id: number; tenantId: number },
    transaction?: Transaction,
  ) {
    return this.findOneWithOptions({
      where: { id, tenantId },
      paranoid: false,
      ...(transaction && {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }),
    });
  }

  async getDeletedKhalaBills(tenantId: number) {
    return this.findAll({
      where: {
        [Op.and]: [
          { tenantId },
          where(col("KhalaBill.deleted_at"), "IS NOT", null),
        ],
      },
      paranoid: false,
      include: [
        {
          association: "member",
          attributes: ["id", "name", "avatar", "email"],
        },
        {
          association: "creator",
          attributes: ["id", "name", "avatar", "email"],
        },
      ],
      order: [[col("KhalaBill.deleted_at"), "DESC"]],
    });
  }

  async permanentlyDeleteExpiredSoftDeleted(
    cutoffDate: Date,
    batchSize = 500,
  ): Promise<number> {
    if (!(cutoffDate instanceof Date) || Number.isNaN(cutoffDate.getTime())) {
      throw new Error("Invalid cutoff date.");
    }

    if (!Number.isInteger(batchSize) || batchSize < 1) {
      throw new Error("Batch size must be a positive integer.");
    }

    let totalDeleted = 0;

    for (;;) {
      const deleted = await this.model.destroy({
        where: where(col("deleted_at"), Op.lte, cutoffDate),
        force: true,
        limit: batchSize,
      });

      totalDeleted += deleted;

      if (deleted < batchSize) {
        break;
      }
    }

    return totalDeleted;
  }
}

export const khalaBillRepository = new KhalaBillRepository();
