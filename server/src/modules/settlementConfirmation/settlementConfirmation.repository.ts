import { BaseRepository } from "@/common/repo/base.repository.js";
import { SettlementConfirmation } from "@/models/index.js";
import type { Includeable, Transaction } from "sequelize";
import type {
  ISettlementConfirmationCreateInput,
  ISettlementConfirmationPagination,
  SettlementConfirmationAction,
} from "./settlementConfirmation.interface.js";

const USER_ATTRIBUTES = ["id", "name", "email", "avatar"];
const PARTY_ATTRIBUTES = ["id", "name", "avatar"];

// The settlement part of a confirmation response. It is also the tenant and
// meal session guard, because the join is required.
const settlementSummaryInclude = (
  tenantId: number,
  mealSessionId: number,
): Includeable => ({
  association: "settlement",
  attributes: [
    "id",
    "status",
    "amount",
    "currency",
    "attemptNumber",
    "memberId",
    "payerId",
    "payeeId",
    "resolutionType",
    "previousAttemptId",
    "rootSettlementId",
    "paymentProviderSnapshot",
    "accountLast4",
  ],
  where: { tenantId, mealSessionId },
  required: true,
  include: [
    { association: "member", attributes: PARTY_ATTRIBUTES, required: false },
    { association: "payer", attributes: PARTY_ATTRIBUTES, required: false },
    { association: "payee", attributes: PARTY_ATTRIBUTES, required: false },
  ],
});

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
          settlementSummaryInclude(tenantId, mealSessionId),
          { association: "user", attributes: USER_ATTRIBUTES },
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
        { association: "user", attributes: USER_ATTRIBUTES },
        settlementSummaryInclude(tenantId, mealSessionId),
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
          { association: "user", attributes: USER_ATTRIBUTES },
          settlementSummaryInclude(tenantId, mealSessionId),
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
