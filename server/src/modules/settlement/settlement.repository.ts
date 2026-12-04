import { BaseRepository } from "@/common/repo/base.repository.js";
import { MealSession, Settlement } from "@/models/index.js";
import type {
  IMySettlementListQuery,
  ISettlementListQuery,
  ISettlementScope,
  ISettlementSummaryQuery,
} from "./settlement.interface.js";
import {
  col,
  fn,
  Op,
  type Attributes,
  type Transaction,
  where as sequelizeWhere,
  type WhereOptions,
  Includeable,
} from "sequelize";
import { MealSessionStatus } from "../mealSession/mealSession.interface.js";

class SettlementRepository extends BaseRepository<Settlement> {
  constructor() {
    super(Settlement);
  }

  private buildWhere(
    scope: ISettlementScope,
    query: ISettlementSummaryQuery,
  ): WhereOptions<Attributes<Settlement>> {
    const where: WhereOptions<Attributes<Settlement>> = {
      tenantId: scope.tenantId,
      mealSessionId: scope.mealSessionId,
      ...(query.status && { status: query.status }),
      ...(query.memberId && { memberId: query.memberId }),
      ...(query.payerId && { payerId: query.payerId }),
      ...(query.payeeId && { payeeId: query.payeeId }),
      ...(query.paymentMethod && { paymentMethod: query.paymentMethod }),
    };

    return where;
  }

  private buildConditions(
    scope: ISettlementScope,
    query: ISettlementSummaryQuery,
  ): WhereOptions[] {
    const conditions: WhereOptions[] = [this.buildWhere(scope, query)];
    if (query.startDate) {
      conditions.push(
        sequelizeWhere(col("Settlement.created_at"), Op.gte, query.startDate),
      );
    }
    if (query.endDate) {
      conditions.push(
        sequelizeWhere(col("Settlement.created_at"), Op.lte, query.endDate),
      );
    }
    return conditions;
  }

  async findSettlements(scope: ISettlementScope, query: ISettlementListQuery) {
    const search = query.search?.trim();
    const conditions = this.buildConditions(scope, query);
    if (search) {
      conditions.push({
        [Op.or]: [
          { "$member.name$": { [Op.like]: `%${search}%` } },
          { "$payer.name$": { [Op.like]: `%${search}%` } },
          { "$payee.name$": { [Op.like]: `%${search}%` } },
        ],
      });
    }

    return this.paginate(
      {
        where: { [Op.and]: conditions },
        include: [
          {
            association: "member",
            attributes: ["id", "name", "avatar"],
            required: false,
          },
          {
            association: "payer",
            attributes: ["id", "name", "avatar"],
            required: false,
          },
          {
            association: "payee",
            attributes: ["id", "name", "avatar"],
            required: false,
          },
          {
            association: "mealSession",
            attributes: ["id", "month", "year"],
            required: true,
            where: { tenantId: scope.tenantId },
          },
        ],
        order: [
          [query.sortBy, query.sortOrder],
          ["id", query.sortOrder],
        ],
      },
      query,
    );
  }

  async findSettlementById(id: string, scope: ISettlementScope) {
    return this.findOneWithOptions({
      where: { id, ...scope },
      include: [
        {
          association: "member",
          attributes: ["id", "name", "avatar"],
          required: false,
        },
        {
          association: "payer",
          attributes: ["id", "name", "avatar"],
          required: false,
        },
        {
          association: "payee",
          attributes: ["id", "name", "avatar"],
          required: false,
        },
        {
          association: "mealSession",
          attributes: ["id", "month", "year"],
          required: true,
          where: { tenantId: scope.tenantId },
        },
        {
          association: "confirmations",
          where: { tenantId: scope.tenantId },
          attributes: [
            "id",
            "userId",
            "partyRole",
            "action",
            "status",
            "confirmedAt",
            "createdAt",
          ],
          required: false,
        },
      ],
    });
  }

  async findSettlementByIdForUpdate(
    id: string,
    scope: ISettlementScope,
    transaction: Transaction,
  ) {
    return this.findOneWithOptions({
      where: { id, ...scope },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findExistingIdempotencyKey(
    tenantId: number,
    idempotencyKey: string,
    transaction?: Transaction,
  ) {
    return this.findOneWithOptions({
      where: { tenantId, idempotencyKey },
      ...(transaction && {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }),
    });
  }

  async findSettlementForMember(
    scope: ISettlementScope,
    memberId: number,
    transaction: Transaction,
  ) {
    return this.findOneWithOptions({
      where: {
        ...scope,
        memberId,
        status: { [Op.notIn]: ["CANCELLED", "EXPIRED"] },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  // Newest attempt first, cancelled ones included. The row is locked, so two
  // requests cannot both decide the next attempt number.
  async findLatestAttemptForMember(
    scope: ISettlementScope,
    memberId: number,
    transaction: Transaction,
  ) {
    return this.findOneWithOptions({
      where: { ...scope, memberId },
      order: [
        ["attemptNumber", "DESC"],
        ["id", "DESC"],
      ],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  // paidAt is set when the payer marks the payment as paid and is never cleared,
  // so it stays true for a settlement that was cancelled later.
  async hasMarkedPaid(
    settlementId: string,
    tenantId: number,
    transaction: Transaction,
  ): Promise<boolean> {
    const row = await this.findOneWithOptions({
      where: {
        id: settlementId,
        tenantId,
        paidAt: { [Op.ne]: null },
      },
      attributes: ["id"],
      transaction,
    });
    return row !== null;
  }

  async findCurrentSettlementForMember(
    scope: ISettlementScope,
    memberId: number,
  ) {
    return this.findOneWithOptions({
      where: {
        ...scope,
        memberId,
        status: { [Op.notIn]: ["CANCELLED", "EXPIRED"] },
      },
      order: [["id", "DESC"]],
    });
  }

  async findSettlementsForMembers(
    scope: ISettlementScope,
    memberIds: number[],
  ) {
    const uniqueMemberIds = [...new Set(memberIds)];
    if (uniqueMemberIds.length === 0) return [];

    return this.findAll({
      where: {
        ...scope,
        memberId: { [Op.in]: uniqueMemberIds },
        status: { [Op.notIn]: ["CANCELLED", "EXPIRED"] },
      },
      order: [["id", "DESC"]],
    });
  }

  async lockMealSession(scope: ISettlementScope, transaction: Transaction) {
    return MealSession.findOne({
      where: {
        id: scope.mealSessionId,
        tenantId: scope.tenantId,
        status: MealSessionStatus.CLOSED,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findSettlementSummary(
    scope: ISettlementScope,
    query: ISettlementSummaryQuery,
  ) {
    const rows = await this.model.findAll({
      attributes: [
        "status",
        "paymentMethod",
        [fn("COUNT", col("id")), "settlementCount"],
        [fn("SUM", col("amount")), "totalAmount"],
      ],
      where: { [Op.and]: this.buildConditions(scope, query) },
      group: ["status", "payment_method"],
      raw: false,
    });

    return rows.map((row) => ({
      status: row.status,
      paymentMethod: row.paymentMethod,
      count: String(row.get("settlementCount") ?? "0"),
      amount: String(row.get("totalAmount") ?? "0"),
    }));
  }

  private listIncludes(tenantId: number): Includeable[] {
    return [
      {
        association: "member",
        attributes: ["id", "name", "avatar"],
        required: false,
      },
      {
        association: "payer",
        attributes: ["id", "name", "avatar"],
        required: false,
      },
      {
        association: "payee",
        attributes: ["id", "name", "avatar"],
        required: false,
      },
      {
        association: "mealSession",
        attributes: ["id", "month", "year"],
        required: true,
        where: { tenantId },
      },
    ];
  }

  // The signed-in user's own settlements: as member, payer or payee
  async findMySettlements(
    scope: ISettlementScope,
    userId: number,
    query: IMySettlementListQuery,
  ) {
    const conditions: WhereOptions[] = [
      { tenantId: scope.tenantId, mealSessionId: scope.mealSessionId },
      {
        [Op.or]: [
          { memberId: userId },
          { payerId: userId },
          { payeeId: userId },
        ],
      },
      ...(query.status ? [{ status: query.status }] : []),
    ];

    return this.paginate(
      {
        where: { [Op.and]: conditions },
        include: this.listIncludes(scope.tenantId),
        order: [
          ["createdAt", query.sortOrder],
          ["id", query.sortOrder],
        ],
      },
      query,
    );
  }

  // Keys "mealSessionId:memberId" of members that already have an active attempt
  async findActiveAttemptKeys(
    tenantId: number,
    items: ReadonlyArray<{ mealSessionId: number; memberId: number }>,
  ): Promise<Set<string>> {
    if (items.length === 0) return new Set();

    const rows = await this.findAll({
      where: {
        tenantId,
        mealSessionId: {
          [Op.in]: [...new Set(items.map((item) => item.mealSessionId))],
        },
        memberId: {
          [Op.in]: [...new Set(items.map((item) => item.memberId))],
        },
        status: { [Op.notIn]: ["CANCELLED", "EXPIRED"] },
      },
      attributes: ["mealSessionId", "memberId"],
    });

    return new Set(rows.map((row) => `${row.mealSessionId}:${row.memberId}`));
  }
}

export const settlementRepository = new SettlementRepository();
