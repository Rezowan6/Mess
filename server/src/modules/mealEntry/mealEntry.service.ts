import sequelize from "@/configs/db.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { ApiError } from "@/utils/ApiError.js";
import { mealRequestRepository } from "../mealRequest/mealRequest.repository.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { mealEntryGenerator } from "./mealEntry.generator.js";
import {
  ICreateMealEntryDto,
  IUpdateMealEntryDto,
} from "./mealEntry.interface.js";
import { mealEntryRepository } from "./mealEntry.repository.js";

class MealEntryService {
  async my({
    userId,
    tenantId,
    mealSessionId,
  }: {
    userId: number;
    tenantId: number;
    mealSessionId: number;
  }) {
    return await mealEntryRepository.getMyMeal({
      tenantId,
      userId,
      mealSessionId,
    });
  }

  async getAllMembersMeal({
    mealSessionId,
    tenantId,
    userId,
    query,
  }: {
    mealSessionId: number;
    tenantId: number;
    userId?: number;
    query: IPaginationQuery;
  }) {
    return await mealEntryRepository.getAllMembersMeals({
      tenantId,
      mealSessionId,
      ...(userId !== undefined ? { userId } : {}),
      query,
    });
  }

  async todayMealEntries({
    date,
    tenantId,
    query,
  }: {
    date: Date;
    tenantId: number;
    query: IPaginationQuery;
  }) {
    return await sequelize.transaction(async (transaction) => {
      return await mealEntryRepository.todayMealEntries(
        { tenantId, date, query },
        transaction,
      );
    });
  }

  async memberSummary({
    tenantId,
    mealSessionId,
    query,
  }: {
    tenantId: number;
    mealSessionId: number;
    query: IPaginationQuery;
  }) {
    return mealEntryRepository.getMemberSummary(
      tenantId,
      mealSessionId,
      query,
    );
  }

  async getMemberMealSummary({
    tenantId,
    mealSessionId,
    query,
  }: {
    tenantId: number;
    mealSessionId: number;
    query: IPaginationQuery;
  }) {
    return await mealEntryRepository.getMemberMealSummary({
      tenantId,
      mealSessionId,
      query,
    });
  }

  // client site not used
  async create(data: ICreateMealEntryDto) {
    const { tenantId, mealSessionId } = data;

    await sequelize.transaction(async (transaction) => {
      await mealSessionRepository.ensureSessionOpen(
        tenantId,
        mealSessionId,
        transaction,
      );
      await mealEntryGenerator.createIfMissing(data, transaction);
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_ENTRY,
      action: RealtimeAction.CREATED,
      tenantId,
      mealSessionId,
    });
  }

  async update(data: IUpdateMealEntryDto) {
    const { id, tenantId, mealSessionId } = data;
    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    const mealEntry = await mealEntryRepository.findOne({
      id,
      tenantId,
      mealSessionId,
    });

    if (!mealEntry) {
      throw new ApiError(404, "Meal Entry not found.");
    }

    await mealEntryRepository.update({ id, tenantId, mealSessionId }, data);

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_ENTRY,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId,
    });

    return null;
  }

  async delete({
    id,
    tenantId,
    mealSessionId,
  }: {
    id: number;
    tenantId: number;
    mealSessionId: number;
  }) {
    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    const mealEntry = await mealRequestRepository.findOne({
      id,
      tenantId,
      mealSessionId,
    });

    if (!mealEntry) {
      throw new ApiError(404, "Meal Entry not found.");
    }

    await mealEntryRepository.delete({ id, tenantId, mealSessionId });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.MEAL_ENTRY,
      action: RealtimeAction.DELETED,
      tenantId,
      mealSessionId,
    });

    return null;
  }
}

export const mealEntryService = new MealEntryService();
