import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { getAppDate, getCurrentMonthAndYear } from "@/utils/date.util.js";
import { UniqueConstraintError } from "sequelize";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";
import {
  ICompletedMealSession,
  MealSessionStatus,
} from "./mealSession.interface.js";
import { mealSessionRepository } from "./mealSession.repository.js";
import { notificationService } from "../notification/notification.service.js";
import { Notification } from "../notification/notification.interface.js";
import sequelize from "@/configs/db.js";
import { mealPreferenceService } from "../MealPreference/mealPreference.service.js";

class MealSessionService {
  async create(tenantId: number, userId: number) {
    const { month, year } = getCurrentMonthAndYear();

    const activeSession = await mealSessionRepository.getOpenSession(tenantId);

    if (activeSession) {
      throw new ApiError(409, "A meal session is already open");
    }

    const sessionNumber = await mealSessionRepository.getNextSessionNumber(
      tenantId,
      year,
      month,
    );

    try {
      const result = await sequelize.transaction(async (transaction) => {
        // 1. Create the new meal session.
        const session = await mealSessionRepository.createWithOptions(
          {
            tenantId,
            month,
            year,
            sessionNumber,
            status: MealSessionStatus.OPEN,
            openedBy: userId,
            openedAt: getAppDate(),
          },
          {
            transaction,
          },
        );

        // 2. Assign existing active tenant preferences to this session.
        // No new preference records will be created.
        await mealPreferenceService.copyFromPreviousSession({
          tenantId,
          currentMealSessionId: session.id,
          transaction,
        });

        await notificationService.notifyActiveMembers({
          eventKey: `meal-session:${session.id}:opened`,
          tenantId,
          mealSessionId: session.id,
          createdBy: userId,
          title: "Meal Session Opened",
          message: `A new meal session (#${session.sessionNumber}) has been opened for ${month}/${year}.`,
          type: Notification.MEAL_SESSION_OPENED,
          transaction,
        });

        return session;
      });

      socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
        resource: RealtimeResource.MEAL_SESSION,
        action: RealtimeAction.CREATED,
        tenantId,
        mealSessionId: result.id,
      });

      return result;
    } catch (error) {
      // দুটো request একসাথে এলে DB-র unique index দ্বিতীয়টা আটকায়
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(409, "A meal session is already open");
      }
      throw error;
    }
  }

  async getCurrentSession(tenantId: number) {
    const session = await mealSessionRepository.getOpenSession(tenantId);

    if (!session) {
      throw new ApiError(404, "No active meal session found.");
    }

    return session;
  }

  async getAll(tenantId: number) {
    return mealSessionRepository.findAll({
      where: { tenantId },
    });
  }

  async getCompletedSessions(
    tenantId: number,
  ): Promise<ICompletedMealSession[]> {
    const sessions = await mealSessionRepository.getCompletedSessions(tenantId);

    return sessions.map((session) => ({
      id: session.id,
      month: session.month,
      status: session.status,
      year: session.year,
      sessionNumber: session.sessionNumber,
      openedAt: session.openedAt ?? null,
      closedAt: session.closedAt ?? null,
    }));
  }

  async close(payload: {
    sessionId: number;
    tenantId: number;
    userId: number;
  }) {
    const { sessionId, tenantId, userId } = payload;

    const isExists = await mealSessionRepository.findOne({
      id: sessionId,
      tenantId,
    });

    if (!isExists) {
      throw new ApiError(404, "Meal session not found.");
    }

    if (isExists.status === MealSessionStatus.CLOSED) {
      throw new ApiError(400, "Meal session already closed.");
    }

    const pendingMealReq = await mealRequestRepository.hasPendingRequests(
      tenantId,
      sessionId,
    );

    if (pendingMealReq) {
      throw new ApiError(
        400,
        "Approve or reject all meal requests before closing session.",
      );
    }

    await sequelize.transaction(async (transaction) => {
      const [affectedRows] = await mealSessionRepository.closeSession(
        sessionId,
        tenantId,
        userId,
        transaction,
      );

      if (affectedRows === 0) {
        throw new ApiError(409, "Meal session is no longer open.");
      }

      await notificationService.notifyActiveMembers({
        eventKey: `meal-session:${sessionId}:closed`,
        tenantId,
        mealSessionId: sessionId,
        createdBy: userId,
        title: "Meal Session Closed",
        message: `Meal session (#${isExists.sessionNumber}) has been closed.`,
        type: Notification.MEAL_SESSION_CLOSED,
        transaction,
      });
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_SESSION,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId: sessionId,
    });

    return null;
  }
}

export const mealSessionService = new MealSessionService();
