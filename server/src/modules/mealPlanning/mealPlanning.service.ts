import { mealEntryRepository } from "../mealEntry/mealEntry.repository.js";
import { mealPreferenceRepository } from "../MealPreference/mealPreference.repository.js";
import { MealRequestStatus } from "../mealRequest/mealRequest.interface.js";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";

import sequelize from "@/configs/db.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { getCurrentMealDate } from "@/utils/mealDate.js";
import { Notification } from "../notification/notification.interface.js";
import { notificationService } from "../notification/notification.service.js";
import type {
  IDailyMealPlanningQuery,
  IMealPlanningResponse,
  IRejectMealPayload,
} from "./mealPlanning.interface.js";
import { ISessionScope } from "@/types/scope.interface.js";
import { logger } from "@/utils/logger.js";

class MealPlanningService {
  async getDailyMealPlanning({
    tenantId,
    mealSessionId,
    meal,
    cursor,
    limit,
    search,
  }: ISessionScope & IDailyMealPlanningQuery): Promise<IMealPlanningResponse> {
    const date = getCurrentMealDate();
    const [{ memberCounts, ...summary }, page] = await Promise.all([
      mealRequestRepository.getDailyPlanningSummary({
        tenantId,
        mealSessionId,
        date,
      }),
      mealRequestRepository.getDailyPlanningMemberPage({
        tenantId,
        mealSessionId,
        date,
        meal,
        limit,
        ...(cursor !== undefined ? { cursor } : {}),
        ...(search !== undefined ? { search } : {}),
      }),
    ]);

    return {
      date,
      summary,
      meal,
      totalMembers: memberCounts[meal],
      memberCounts,
      members: page.members,
      nextCursor: page.nextCursor,
    };
  }

  async rejectMeal({
    tenantId,
    userId,
    managerId,
    mealSessionId,
    meal,
  }: IRejectMealPayload) {
    const result = await sequelize.transaction(async (transaction) => {
      // Row lock: a concurrent reject waits here, then sees the meal is already off
      const preference = await mealPreferenceRepository.findOneWithOptions({
        where: { tenantId, userId, mealSessionId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!preference) {
        throw new ApiError(404, "Meal preference not found");
      }

      if (Number(preference[meal]) <= 0) {
        throw new ApiError(
          400,
          `${meal} is already turned off for this member.`,
        );
      }

      const todayRequest = await mealRequestRepository.findTodayRequest({
        tenantId,
        userId,
        date: getCurrentMealDate(),
        mealSessionId,
        transaction,
      });

      if (todayRequest) {
        await mealRequestRepository.update(
          { id: todayRequest.id, tenantId, mealSessionId },
          { [meal]: 0 },
          { transaction },
        );

        // Affects 0 rows if no entry exists, so no status check is needed
        await mealEntryRepository.update(
          { mealRequestId: todayRequest.id, tenantId, mealSessionId },
          { [meal]: 0 },
          { transaction },
        );
      }

      return mealPreferenceRepository.update(
        { id: preference.id, tenantId, mealSessionId },
        { [meal]: 0 },
        { transaction },
      );
    });

    const payload = {
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    };

    for (const resource of [
      RealtimeResource.MEAL_PLANNING,
      RealtimeResource.MEAL_ENTRY,
    ]) {
      socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
        ...payload,
        resource,
      });
    }

    // Only the affected member needs these, which avoids tenant-wide refetches
    for (const resource of [
      RealtimeResource.MEAL_PREFERENCE,
      RealtimeResource.MEAL_REQUEST,
    ]) {
      socketService.emitToTenantUser(
        tenantId,
        userId,
        SocketEvent.DATA_UPDATED,
        {
          ...payload,
          resource,
        },
      );
    }

    try {
      await notificationService.create({
        tenantId,
        userId,
        createdBy: managerId,
        mealSessionId,
        title: "Meal Rejected",
        message: `Your ${meal} meal has been turned off by the manager.`,
        type: Notification.MEAL_REJECTED,
      });
    } catch (error) {
      // The change is already committed, so do not fail the request
      logger.error(
        { error, tenantId, userId },
        "Meal reject notification failed",
      );
    }

    return result;
  }
}

export const mealPlanningService = new MealPlanningService();
