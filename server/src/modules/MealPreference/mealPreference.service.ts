import sequelize from "@/configs/db.js";
import { checkMealCutoff } from "@/helpers/checkMealCutoff.helper.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { formatDate } from "@/utils/date.util.js";
import { getCurrentMealDate } from "@/utils/mealDate.js";
import { Transaction } from "sequelize";
import { MealRequestStatus } from "../mealRequest/mealRequest.interface.js";
import { mealRequestGenerationJobService } from "../mealRequestGenerationJob/mealRequestGenerationJob.service.js";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { mealSettingRepository } from "../mealSetting/mealSetting.repository.js";
import {
  ICopyMealPreferencePayload,
  IUpsertPayload,
} from "./mealPreference.interface.js";
import { mealPreferenceRepository } from "./mealPreference.repository.js";

class MealPreferenceService {
  async upsert({ tenantId, userId, mealSessionId, payload }: IUpsertPayload) {
    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    /**
     * Meal date is based on Maghrib.
     *
     * Before Maghrib → Today
     * After Maghrib  → Tomorrow
     */
    const date = getCurrentMealDate();

    const result = await sequelize.transaction(async (transaction) => {
      /**
       * Get meal setting.
       */
      const mealSetting = await this.getMealSetting(tenantId);

      /**
       * Find existing meal preference.
       */
      const existingPreference =
        await mealPreferenceRepository.findOneWithOptions({
          where: {
            tenantId,
            userId,
            mealSessionId,
          },
          transaction,
        });

      // Runs for the first preference and for updates
      this.validateMealCutoff(existingPreference, payload, mealSetting);

      /**
       * ============================================================
       * CREATE / UPDATE MEAL PREFERENCE
       * ============================================================
       */
      let preference;

      if (!existingPreference) {
        preference = await this.createMealPreference({
          tenantId,
          userId,
          mealSessionId,
          payload,
          transaction,
        });
      } else {
        preference = await this.updateMealPreference({
          preferenceId: existingPreference.id,
          payload,
          transaction,
        });
      }

      /**
       * ============================================================
       * CREATE / UPDATE MEAL REQUEST
       * ============================================================
       */
      await this.updateMealRequest({
        tenantId,
        userId,
        mealSessionId,
        date,
        payload,
        transaction,
      });

      return preference;
    });

    /**
     * Transaction successfully committed.
     */
    this.emitMealPlanningUpdated({ tenantId, mealSessionId });

    return result;
  }

  async createAutoMealReq(targetDate: string) {
    const jobsAffectedCount =
      await mealRequestGenerationJobService.enqueueForDate(targetDate);

    return {
      date: targetDate,
      jobsAffectedCount,
    };
  }

  /**
   * ============================================================
   * CREATE MEAL PREFERENCE
   * ============================================================
   */
  private async createMealPreference({
    tenantId,
    userId,
    mealSessionId,
    payload,
    transaction,
  }: {
    tenantId: number;
    userId: number;
    mealSessionId: number;
    payload: IUpsertPayload["payload"];
    transaction: Transaction;
  }) {
    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    return mealPreferenceRepository.createWithOptions(
      {
        tenantId,
        userId,
        mealSessionId,
        breakfast: payload.breakfast,
        lunch: payload.lunch,
        dinner: payload.dinner,
        guestMeal: payload.guestMeal ?? 0,
        isActive: true,
      },
      {
        transaction,
      },
    );
  }

  /**
   * ============================================================
   * GET MEAL SETTING
   * ============================================================
   */
  private async getMealSetting(tenantId: number) {
    const mealSetting = await mealSettingRepository.findOne({
      tenantId,
    });

    if (!mealSetting) {
      throw new ApiError(404, "Meal setting not found");
    }

    return mealSetting;
  }

  /**
   * ============================================================
   * VALIDATE MEAL CUTOFF
   * ============================================================
   */
  private validateMealCutoff(
    existingPreference: any,
    payload: IUpsertPayload["payload"],
    mealSetting: any,
  ) {
    const meals = ["breakfast", "lunch", "dinner"] as const;

    for (const meal of meals) {
      // First time there is no previous value, so it starts from 0
      const previous = Number(existingPreference?.[meal] ?? 0);
      const next = Number(payload[meal] ?? 0);

      if (previous !== next) {
        checkMealCutoff({ mealSetting, meal });
      }
    }
  }

  /**
   * ============================================================
   * UPDATE MEAL REQUEST
   * ============================================================
   */
  private async updateMealRequest({
    tenantId,
    userId,
    mealSessionId,
    date,
    payload,
    transaction,
  }: {
    tenantId: number;
    userId: number;
    mealSessionId: number;
    date: Date;
    payload: {
      breakfast?: number;
      lunch?: number;
      dinner?: number;
      guestMeal?: number;
    };
    transaction: Transaction;
  }) {
    /**
     * Find request for this specific date.
     */
    const existingRequest = await mealRequestRepository.findOneByDate({
      tenantId,
      userId,
      mealSessionId,
      date,
      transaction,
    });

    /**
     * ============================================================
     * CREATE NEW DAILY MEAL REQUEST
     * ============================================================
     */
    if (!existingRequest) {
      return await mealRequestRepository.createWithOptions(
        {
          tenantId,
          userId,
          mealSessionId,
          date,
          calendarDate: formatDate(date),

          breakfast: payload.breakfast ?? 0,
          lunch: payload.lunch ?? 0,
          dinner: payload.dinner ?? 0,
          guestMeal: payload.guestMeal ?? 0,

          status: MealRequestStatus.PENDING,
        },
        { transaction },
      );
    }

    /**
     * ============================================================
     * UPDATE EXISTING DAILY MEAL REQUEST
     * ============================================================
     */
    return await mealRequestRepository.updateById(
      existingRequest.id,
      {
        breakfast: payload.breakfast ?? 0,
        lunch: payload.lunch ?? 0,
        dinner: payload.dinner ?? 0,
        guestMeal: payload.guestMeal ?? 0,
      },
      transaction,
    );
  }

  /**
   * ============================================================
   * UPDATE MEAL PREFERENCE
   * ============================================================
   */
  private async updateMealPreference({
    preferenceId,
    payload,
    transaction,
  }: {
    preferenceId: number;
    payload: IUpsertPayload["payload"];
    transaction: Transaction;
  }) {
    return mealPreferenceRepository.update(
      { id: preferenceId },
      {
        breakfast: payload.breakfast,
        lunch: payload.lunch,
        dinner: payload.dinner,
        guestMeal: payload.guestMeal ?? 0,
      },
      {
        transaction,
      },
    );
  }

  /**
   * ============================================================
   * SOCKET EVENT
   * ============================================================
   */
  private emitMealPlanningUpdated(payload: {
    tenantId: number;
    mealSessionId: number;
  }) {
    socketService.emitToTenant(payload.tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_PLANNING,
      action: RealtimeAction.UPDATED,
      tenantId: payload.tenantId,
      mealSessionId: payload.mealSessionId,
    });
  }

  async getMyPreference({
    tenantId,
    mealSessionId,
    userId,
  }: {
    tenantId: number;
    mealSessionId: number;
    userId: number;
  }) {
    return await mealPreferenceRepository.getMyPreference({
      tenantId,
      mealSessionId,
      userId,
    });
  }

  // baki ace pore korbo ingsa-allah-----
  async copyFromPreviousSession({
    tenantId,
    previousMealSessionId,
    currentMealSessionId,
  }: ICopyMealPreferencePayload) {
    return sequelize.transaction(async (transaction) => {
      const previousPreferences =
        await mealPreferenceRepository.getByMealSession({
          tenantId,
          mealSessionId: previousMealSessionId,
        });

      if (!previousPreferences.length) {
        return {
          copiedCount: 0,
        };
      }

      const newPreferences = previousPreferences.map((preference) => ({
        tenantId,

        mealSessionId: currentMealSessionId,

        userId: preference.userId,

        breakfast: preference.breakfast,

        lunch: preference.lunch,

        dinner: preference.dinner,

        guestMeal: preference.guestMeal,

        isActive: true,
      }));

      await mealPreferenceRepository.bulkCreate(newPreferences, {
        transaction,
      });

      return {
        copiedCount: newPreferences.length,
      };
    });
  }
}

export const mealPreferenceService = new MealPreferenceService();
