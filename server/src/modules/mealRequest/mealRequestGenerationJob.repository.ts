import sequelize from "@/configs/db.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import {
  IAutoMealPreference,
  MealRequestGenerationJobStatus,
} from "@/modules/mealRequest/mealRequestGenerationJob.interface.js";
import { MealRequestGenerationJob } from "@/modules/mealRequest/mealRequestGenerationJob.model.js";
import { Op, QueryTypes, Transaction } from "sequelize";

export class MealRequestGenerationJobRepository {
  async enqueueForDate(targetDate: string): Promise<number> {
    const [, affectedRows] = await sequelize.query(
      `
        INSERT INTO meal_request_generation_jobs (
          tenant_id,
          meal_session_id,
          target_date,
          status,
          total_eligible_preferences,
          available_at,
          created_at,
          updated_at
        )
        SELECT
          eligible.tenant_id,
          eligible.meal_session_id,
          :targetDate,
          'pending',
          eligible.total_eligible_preferences,
          NOW(),
          NOW(),
          NOW()
        FROM (
          SELECT
            t.id AS tenant_id,
            s.id AS meal_session_id,
            COUNT(p.id) AS total_eligible_preferences
          FROM tenants t
          INNER JOIN meal_sessions s
            ON s.tenant_id = t.id
            AND s.status = 'open'
            AND s.deleted_at IS NULL
            AND s.id = (
              SELECT MIN(open_session.id)
              FROM meal_sessions open_session
              WHERE open_session.tenant_id = t.id
                AND open_session.status = 'open'
                AND open_session.deleted_at IS NULL
            )
          INNER JOIN meal_preferences p
            ON p.tenant_id = t.id
            AND p.is_active = 1
            AND p.deleted_at IS NULL
            AND p.breakfast >= 0
            AND p.lunch >= 0
            AND p.dinner >= 0
            AND p.guest_meal >= 0
          INNER JOIN users u
            ON u.id = p.user_id
            AND u.deleted_at IS NULL
            AND u.status = 'active'
          INNER JOIN tenant_memberships m
            ON m.tenant_id = p.tenant_id
            AND m.user_id = p.user_id
            AND m.status = 'active'
            AND m.deleted_at IS NULL
          WHERE t.status = 'active'
            AND t.deleted_at IS NULL
          GROUP BY t.id, s.id
        ) eligible
        ON DUPLICATE KEY UPDATE id = id
      `,
      {
        replacements: { targetDate },
        type: QueryTypes.INSERT,
      },
    );

    return Number(affectedRows);
  }

  async findRunnableForUpdate(
    workerId: string,
    now: Date,
    transaction: Transaction,
  ): Promise<MealRequestGenerationJob | null> {
    return MealRequestGenerationJob.findOne({
      where: {
        [Op.or]: [
          {
            status: MealRequestGenerationJobStatus.PENDING,
            availableAt: { [Op.lte]: now },
          },
          {
            status: MealRequestGenerationJobStatus.PROCESSING,
            lockedBy: workerId,
          },
          {
            status: MealRequestGenerationJobStatus.PROCESSING,
            leaseExpiresAt: { [Op.lte]: now },
          },
        ],
      },
      order: [
        ["availableAt", "ASC"],
        ["id", "ASC"],
      ],
      transaction,
      lock: transaction.LOCK.UPDATE,
      skipLocked: true,
    });
  }

  async findEligiblePreferences({
    tenantId,
    mealSessionId,
    afterId,
    limit,
    transaction,
  }: {
    tenantId: number;
    mealSessionId: number;
    afterId: number;
    limit: number;
    transaction: Transaction;
  }): Promise<IAutoMealPreference[]> {
    return sequelize.query<IAutoMealPreference>(
      `
        SELECT
          p.id,
          p.user_id AS userId,
          p.breakfast,
          p.lunch,
          p.dinner,
          p.guest_meal AS guestMeal
        FROM meal_preferences p
        INNER JOIN tenants t
          ON t.id = p.tenant_id
          AND t.status = 'active'
          AND t.deleted_at IS NULL
        INNER JOIN meal_sessions s
          ON s.id = :mealSessionId
          AND s.tenant_id = p.tenant_id
          AND s.status = 'open'
          AND s.deleted_at IS NULL
          AND s.id = (
            SELECT MIN(open_session.id)
            FROM meal_sessions open_session
            WHERE open_session.tenant_id = p.tenant_id
              AND open_session.status = 'open'
              AND open_session.deleted_at IS NULL
          )
        INNER JOIN users u
          ON u.id = p.user_id
          AND u.deleted_at IS NULL
          AND u.status = 'active'
        INNER JOIN tenant_memberships m
          ON m.tenant_id = p.tenant_id
          AND m.user_id = p.user_id
          AND m.status = 'active'
          AND m.deleted_at IS NULL
        WHERE p.tenant_id = :tenantId
          AND p.id > :afterId
          AND p.is_active = 1
          AND p.deleted_at IS NULL
          AND p.breakfast >= 0
          AND p.lunch >= 0
          AND p.dinner >= 0
          AND p.guest_meal >= 0
        ORDER BY p.id ASC
        LIMIT :limit
        FOR UPDATE
      `,
      {
        replacements: { tenantId, mealSessionId, afterId, limit },
        type: QueryTypes.SELECT,
        transaction,
      },
    );
  }

  async findExistingRequests({
    tenantId,
    mealSessionId,
    userIds,
    calendarDate,
    dateStart,
    dateEnd,
    transaction,
  }: {
    tenantId: number;
    mealSessionId: number;
    userIds: number[];
    calendarDate: string;
    dateStart: Date;
    dateEnd: Date;
    transaction: Transaction;
  }): Promise<Set<number>> {
    if (userIds.length === 0) return new Set();

    const requests = await MealRequest.findAll({
      where: {
        tenantId,
        mealSessionId,
        userId: { [Op.in]: userIds },
        [Op.or]: [
          { calendarDate },
          {
            date: {
              [Op.between]: [dateStart, dateEnd],
            },
          },
        ],
      },
      attributes: ["userId"],
      paranoid: false,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    return new Set(requests.map((request) => request.userId));
  }
}

export const mealRequestGenerationJobRepository =
  new MealRequestGenerationJobRepository();
