import sequelize from "@/configs/db.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import {
  IAutoMealPreference,
  MealRequestGenerationJobStatus,
} from "@/modules/mealRequestGenerationJob/mealRequestGenerationJob.interface.js";
import { MealRequestGenerationJob } from "@/modules/mealRequestGenerationJob/mealRequestGenerationJob.model.js";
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
        t.id,
        s.id,
        :targetDate,
        'pending',
        0,
        NOW(),
        NOW(),
        NOW()
      FROM tenants t
      INNER JOIN meal_settings ms
        ON ms.tenant_id = t.id
        AND ms.auto_approve_meal_request = 1
        AND ms.deleted_at IS NULL

      INNER JOIN meal_sessions s
        ON s.tenant_id = t.id
        AND s.status = 'open'
        AND s.deleted_at IS NULL

      WHERE t.status = 'active'
        AND t.deleted_at IS NULL
      ON DUPLICATE KEY UPDATE
        updated_at = meal_request_generation_jobs.updated_at
    `,
      {
        replacements: { targetDate },
        type: QueryTypes.INSERT,
      },
    );

    return Number(affectedRows);
  }

  async countEligiblePreferences({
    tenantId,
    mealSessionId,
    transaction,
  }: {
    tenantId: number;
    mealSessionId: number;
    transaction: Transaction;
  }): Promise<number> {
    const [result] = await sequelize.query<{ total: number | string }>(
      `
      SELECT COUNT(*) AS total
      FROM meal_preferences p
      WHERE p.tenant_id = :tenantId
        AND p.meal_session_id = :mealSessionId
        AND p.is_active = 1
        AND p.deleted_at IS NULL
        AND p.breakfast >= 0
        AND p.lunch >= 0
        AND p.dinner >= 0
        AND p.guest_meal >= 0
        AND (
          p.breakfast +
          p.lunch +
          p.dinner +
          p.guest_meal
        ) > 0
        AND EXISTS (
          SELECT 1 FROM tenants t
          WHERE t.id = p.tenant_id
            AND t.status = 'active'
            AND t.deleted_at IS NULL
        )
        AND EXISTS (
          SELECT 1 FROM meal_sessions s
          WHERE s.id = p.meal_session_id
            AND s.tenant_id = p.tenant_id
            AND s.status = 'open'
            AND s.deleted_at IS NULL
        )
        AND EXISTS (
          SELECT 1 FROM users u
          WHERE u.id = p.user_id
            AND u.deleted_at IS NULL
            AND u.status = 'active'
        )
        AND EXISTS (
          SELECT 1 FROM tenant_memberships m
          WHERE m.tenant_id = p.tenant_id
            AND m.user_id = p.user_id
            AND m.status = 'active'
            AND m.deleted_at IS NULL
        )
    `,
      {
        replacements: { tenantId, mealSessionId },
        type: QueryTypes.SELECT,
        transaction,
      },
    );

    return Number(result?.total ?? 0);
  }

  async findRunnableForUpdate(
    workerId: string,
    now: Date,
    transaction: Transaction,
  ): Promise<MealRequestGenerationJob | null> {
    const [runnableJob] = await sequelize.query<{ id: number }>(
      `
    SELECT j.id
    FROM meal_request_generation_jobs j
    WHERE EXISTS (
      SELECT 1
      FROM meal_settings ms
      WHERE ms.tenant_id = j.tenant_id
        AND ms.auto_approve_meal_request = 1
        AND ms.deleted_at IS NULL
    )
    AND (
      (
        j.status = :pendingStatus
        AND j.available_at <= :now
      )
      OR (
        j.status = :processingStatus
        AND j.locked_by = :workerId
      )
      OR (
        j.status = :processingStatus
        AND j.lease_expires_at <= :now
      )
    )
    ORDER BY j.available_at ASC, j.id ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED
    `,
      {
        replacements: {
          pendingStatus: MealRequestGenerationJobStatus.PENDING,
          processingStatus: MealRequestGenerationJobStatus.PROCESSING,
          workerId,
          now,
        },
        type: QueryTypes.SELECT,
        transaction,
      },
    );

    if (!runnableJob) return null;

    return MealRequestGenerationJob.findByPk(runnableJob.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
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
        WHERE p.tenant_id = :tenantId
          AND p.meal_session_id = :mealSessionId
          AND p.id > :afterId
          AND p.is_active = 1
          AND p.deleted_at IS NULL
          AND p.breakfast >= 0
          AND p.lunch >= 0
          AND p.dinner >= 0
          AND p.guest_meal >= 0
          -- Every meal is OFF: the member is not eating, so no empty request is created
          AND (p.breakfast + p.lunch + p.dinner + p.guest_meal) > 0
          -- The checks below are subqueries, so FOR UPDATE locks only the preference rows
          -- and not the tenant, session, user and membership rows as the joins used to
          AND EXISTS (
            SELECT 1 FROM tenants t
            WHERE t.id = p.tenant_id
              AND t.status = 'active'
              AND t.deleted_at IS NULL
          )
          AND EXISTS (
            SELECT 1 FROM meal_sessions s
            WHERE s.id = p.meal_session_id
              AND s.tenant_id = p.tenant_id
              AND s.status = 'open'
              AND s.deleted_at IS NULL
          )
          AND EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = p.user_id
              AND u.deleted_at IS NULL
              AND u.status = 'active'
          )
          AND EXISTS (
            SELECT 1 FROM tenant_memberships m
            WHERE m.tenant_id = p.tenant_id
              AND m.user_id = p.user_id
              AND m.status = 'active'
              AND m.deleted_at IS NULL
          )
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
