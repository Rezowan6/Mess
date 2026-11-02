import { BaseRepository } from "@/common/repo/base.repository.js";
import { SettlementConfirmation } from "@/models/index.js";
import type {
  ISettlementConfirmationCreateInput,
  ISettlementConfirmationPagination,
  SettlementConfirmationAction,
} from "./settlementConfirmation.interface.js";
import type { Transaction } from "sequelize";

class SettlementConfirmationRepository extends BaseRepository<SettlementConfirmation> {
  constructor() {
    super(SettlementConfirmation);
  }

  async findBySettlementId(
    settlementId: string,
    tenantId: number,
    mealSessionId: number,
    pagination: ISettlementConfirmationPagination,
  ) {
    return this.paginate(
      {
        where: { settlementId, tenantId },
        include: [
          {
            association: "settlement",
            attributes: [],
            where: { tenantId, mealSessionId },
            required: true,
          },
          {
            association: "user",
            attributes: ["id", "name", "email", "avatar"],
          },
        ],
        order: [
          ["createdAt", pagination.sortOrder],
          ["id", pagination.sortOrder],
        ],
      },
      { page: pagination.page, limit: pagination.limit },
    );
  }

  async findBySettlementAndUser(
    settlementId: string,
    tenantId: number,
    userId: number,
    action: SettlementConfirmationAction,
    transaction: Transaction,
  ) {
    return this.findOneWithOptions({
      where: { settlementId, tenantId, userId, action },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findSettlementConfirmationById(
    id: string,
    tenantId: number,
    mealSessionId: number,
  ) {
    return this.findOneWithOptions({
      where: { id, tenantId },
      include: [
        {
          association: "user",
          attributes: ["id", "name", "email", "avatar"],
        },
        {
          association: "settlement",
          attributes: [],
          where: { tenantId, mealSessionId },
          required: true,
        },
      ],
    });
  }

  async findUserConfirmations(
    tenantId: number,
    mealSessionId: number,
    userId: number,
    pagination: ISettlementConfirmationPagination,
  ) {
    return this.paginate(
      {
        where: { tenantId, userId },
        include: [
          {
            association: "user",
            attributes: ["id", "name", "email", "avatar"],
          },
          {
            association: "settlement",
            attributes: [],
            where: { tenantId, mealSessionId },
            required: true,
          },
        ],
        order: [
          ["createdAt", pagination.sortOrder],
          ["id", pagination.sortOrder],
        ],
      },
      { page: pagination.page, limit: pagination.limit },
    );
  }

  async createConfirmation(
    data: ISettlementConfirmationCreateInput,
    transaction: Transaction,
  ) {
    return this.createWithOptions(data, { transaction, validate: true });
  }
}

export const settlementConfirmationRepository =
  new SettlementConfirmationRepository();
