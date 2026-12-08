import { BaseRepository } from "@/common/repo/base.repository.js";
import { MealSession } from "@/models/index.js";
import { ApiError } from "@/utils/ApiError.js";
import { Transaction } from "sequelize";
import { MealSessionStatus } from "./mealSession.interface.js";

export class MealSessionRepository extends BaseRepository<MealSession> {
  constructor() {
    super(MealSession);
  }

  async ensureSessionOpen(
    tenantId: number,
    mealSessionId: number,
    transaction?: Transaction | null,
    options: { lock?: boolean; lockMode?: "share" | "update" } = {},
  ) {
    const mealSession = await this.findOneWithOptions({
      where: {
        id: mealSessionId,
        tenantId,
      },
      attributes: ["id", "tenantId", "status"],
      raw: true,
      ...(transaction
        ? {
            transaction,
            ...(options.lock
              ? {
                  lock:
                    options.lockMode === "share"
                      ? transaction.LOCK.SHARE
                      : transaction.LOCK.UPDATE,
                }
              : {}),
          }
        : {}),
    });

    if (!mealSession) {
      throw new ApiError(404, "Meal session not found.");
    }

    if (mealSession.status !== MealSessionStatus.OPEN) {
      throw new ApiError(
        409,
        "This meal session is closed. Create, update, or delete operations are not allowed.",
      );
    }

    return mealSession;
  }

  async getOpenSession(tenantId: number) {
    return await this.findOne({
      tenantId,
      status: MealSessionStatus.OPEN,
    });
  }

  async closeSession(
    id: number,
    tenantId: number,
    userId: number,
    transaction?: Transaction | null,
  ) {
    return this.update(
      { id, tenantId, status: MealSessionStatus.OPEN },
      {
        status: MealSessionStatus.CLOSED,
        closedBy: userId,
        closedAt: new Date(),
      },
      {
        ...(transaction ? { transaction } : {}),
      },
    );
  }

  async getCompletedSessions(tenantId: number) {
    return this.findAll({
      where: { tenantId },
      attributes: [
        "id",
        "month",
        "year",
        "status",
        "sessionNumber",
        "openedAt",
        "closedAt",
      ],
      order: [
        ["year", "DESC"],
        ["month", "DESC"],
        ["sessionNumber", "DESC"],
        ["id", "DESC"],
      ],
    });
  }

  async getNextSessionNumber(tenantId: number, year: number, month: number) {
    const max = await this.model.max("sessionNumber", {
      where: { tenantId, year, month },
      paranoid: false, // soft-delete করা session-এর নম্বরও ধরতে হবে
    });

    return (Number(max) || 0) + 1;
  }
}

export const mealSessionRepository = new MealSessionRepository();
