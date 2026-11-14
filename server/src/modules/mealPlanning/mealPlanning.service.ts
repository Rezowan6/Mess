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
    const [summary, page] = await Promise.all([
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
      const preference = await mealPreferenceRepository.findOneWithOptions({
        where: {
          tenantId,
          userId,
          mealSessionId,
        },
        transaction,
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

      const date = getCurrentMealDate();

      const todayRequest = await mealRequestRepository.findTodayRequest({
        tenantId,
        userId,
        date,
        mealSessionId,
        transaction,
      });

      if (todayRequest) {
        await mealRequestRepository.update(
          { id: todayRequest.id, tenantId, mealSessionId },
          {
            [meal]: 0,
          },
          { transaction },
        );
      }

      if (todayRequest && todayRequest.status === MealRequestStatus.APPROVED) {
        const entry = await mealEntryRepository.findOneWithOptions({
          where: {
            mealRequestId: todayRequest.id,
            tenantId,
            mealSessionId,
          },
          transaction,
        });

        if (entry) {
          await mealEntryRepository.update(
            { mealRequestId: todayRequest.id, tenantId, mealSessionId },
            {
              [meal]: 0,
            },
            { transaction },
          );
        }
      }

      const updatedPreference = await mealPreferenceRepository.update(
        { id: preference.id, tenantId, mealSessionId },
        {
          [meal]: 0,
        },
        { transaction },
      );

      return updatedPreference;
    });

    await notificationService.create({
      tenantId,
      userId,
      createdBy: managerId,
      mealSessionId,
      title: "Meal Rejected",
      message: `Your ${meal} meal has been turned off by the manager.`,
      type: Notification.MEAL_REJECTED,
    });

    // Transaction successfully committed
    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_PLANNING,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_ENTRY,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    });

    return result;
  }
}

export const mealPlanningService = new MealPlanningService();
