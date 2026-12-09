import { BaseRepository } from "@/common/repo/base.repository.js";
import {
  Attributes,
  CreationAttributes,
  literal,
  Op,
  Transaction,
} from "sequelize";

import { buildSearchCondition } from "@/common/utils/search.util.js";
import { User } from "@/models/index.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { getSearchQuery } from "@/utils/string.util.js";
import { RicePaymentStatus, RicePurchaseType } from "./rice.interface.js";
import { Rice } from "./rice.model.js";

class RiceRepository extends BaseRepository<Rice> {
  constructor() {
    super(Rice);
  }

  async createRice(
    data: CreationAttributes<Rice>,
    transaction?: Transaction | null,
  ): Promise<Rice> {
    return this.createWithOptions(data, {
      ...(transaction ? { transaction } : {}),
    });
  }

  async getRiceById(
    tenantId: number,
    mealSessionId: number,
    id: number,
    transaction?: Transaction | null,
  ): Promise<Rice | null> {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
        mealSessionId,
      },
      include: [
        {
          model: User,
          as: "creator",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
      ...(transaction ? { transaction } : {}),
    });
  }

  async getAllRice(tenantId: number, mealSessionId: number): Promise<Rice[]> {
    return this.findAll({
      where: {
        tenantId,
        mealSessionId,
      },
      include: [
        {
          model: User,
          as: "creator",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  async getPaginatedRice(
    tenantId: number,
    mealSessionId: number,
    query: IPaginationQuery,
  ) {
    return this.paginate(
      {
        where: {
          tenantId,
          mealSessionId,
          ...buildSearchCondition(["supplierName", "paymentStatus", "purchaseType", "purchaseDate", "supplierPhone"], getSearchQuery(query)),
        },
        include: [
          {
            model: User,
            as: "creator",
            attributes: ["id", "name", "email", "avatar"],
          },
        ],
        order: [
          [
            literal(
              "CASE payment_status WHEN 'DUE' THEN 0 WHEN 'PARTIAL' THEN 1 WHEN 'SETTLED' THEN 2 WHEN 'PAID' THEN 3 ELSE 4 END",
            ),
            "ASC",
          ],
          ["createdAt", "DESC"],
        ],
      },
      query,
    );
  }

  /**
   * Locks and returns all CREDIT rice purchases that may still have due
   * for the given tenant + meal session. Must run inside a transaction.
   * Ordered by id so concurrent transactions always lock rows in the same order.
   */
  async getOutstandingCreditRiceForUpdate(
    tenantId: number,
    mealSessionId: number,
    transaction: Transaction,
  ): Promise<Rice[]> {
    return this.findAll({
      where: {
        tenantId,
        mealSessionId,
        purchaseType: RicePurchaseType.CREDIT,
        paymentStatus: {
          [Op.in]: [RicePaymentStatus.DUE, RicePaymentStatus.PARTIAL],
        },
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async updateRice(
    tenantId: number,
    mealSessionId: number,
    id: number,
    data: Partial<Attributes<Rice>>,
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

  async deleteRice(
    tenantId: number,
    mealSessionId: number,
    id: number,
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
        force: true,
      },
    );
  }

  async getRiceSummary(
    tenantId: number,
    mealSessionId: number,
  ): Promise<{
    totalQuantity: number;
    totalAmount: number;
  }> {
    const riceRecords = await this.getAllRice(tenantId, mealSessionId);

    return {
      totalQuantity: riceRecords.reduce(
        (sum, rice) => sum + Number(rice.quantity),
        0,
      ),
      totalAmount: riceRecords.reduce(
        (sum, rice) => sum + Number(rice.totalAmount),
        0,
      ),
    };
  }
  async getTotalRiceExpense(
    tenantId: number,
    mealSessionId: number,
  ): Promise<number> {
    const riceRecords = await this.getAllRice(tenantId, mealSessionId);

    return riceRecords.reduce((sum, rice) => sum + Number(rice.totalAmount), 0);
  }

  async updatePaymentStatus(
    tenantId: number,
    mealSessionId: number,
    id: number,
    paymentStatus: Rice["paymentStatus"],
    transaction?: Transaction | null,
  ): Promise<[number]> {
    return this.updateRice(
      tenantId,
      mealSessionId,
      id,
      { paymentStatus },
      transaction,
    );
  }

  async updateWithTransaction(
    tenantId: number,
    mealSessionId: number,
    id: number,
    data: Partial<Attributes<Rice>>,
    transaction: Transaction,
  ): Promise<[number]> {
    return this.updateRice(tenantId, mealSessionId, id, data, transaction);
  }
}

export const riceRepository = new RiceRepository();
