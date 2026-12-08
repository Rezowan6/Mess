import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import sequelize from "@/configs/db.js";
import { ApiError } from "@/utils/ApiError.js";
import { notificationService } from "../notification/notification.service.js";
import { Notification } from "../notification/notification.interface.js";
import type { Transaction } from "sequelize";
import { noticeRepository } from "./notice.repository.js";

class NoticeService {
  async create(
    tenantId: number,
    userId: number,
    mealSessionId: number,
    payload: {
      title: string;
      description: string;
    },
  ) {
    const notice = await sequelize.transaction(async (transaction) => {
      const createdNotice = await noticeRepository.createWithOptions(
        {
          ...payload,
          tenantId,
          mealSessionId,
          createdBy: userId,
        },
        { transaction },
      );

      await notificationService.notifyActiveMembers({
        eventKey: `notice:${createdNotice.id}:created`,
        tenantId,
        mealSessionId: createdNotice.mealSessionId,
        createdBy: userId,
        title: "New Notice",
        message: createdNotice.title,
        type: Notification.NOTICE_ADDED,
        transaction,
      });

      return createdNotice;
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.NOTICE,
      action: RealtimeAction.CREATED,
      tenantId,
      mealSessionId: notice.mealSessionId,
    });

    return notice;
  }

  async getAll(tenantId: number, mealSessionId: number) {
    return noticeRepository.getAll(tenantId, mealSessionId);
  }

  async findById(id: number, tenantId: number, transaction?: Transaction) {
    const notice = await noticeRepository.findOneWithOptions({
      where: { tenantId, id },
      ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {}),
    });

    if (!notice) {
      throw new ApiError(404, "Notice not found");
    }

    return notice;
  }

  async update(
    id: number,
    tenantId: number,
    userId: number,
    payload: {
      title: string;
      description: string;
    },
  ) {
    const { title, description } = payload;
    const result = await sequelize.transaction(async (transaction) => {
      await this.findById(id, tenantId, transaction);

      const updateResult = await noticeRepository.update(
        { id, tenantId },
        { title, description },
        { transaction },
      );
      const updatedNotice = await this.findById(id, tenantId, transaction);

      await notificationService.notifyActiveMembers({
        eventKey: `notice:${id}:updated:${updatedNotice.updatedAt.getTime()}`,
        tenantId,
        mealSessionId: updatedNotice.mealSessionId,
        createdBy: userId,
        title: "Notice Updated",
        message: `The notice "${updatedNotice.title}" was updated.`,
        type: Notification.NOTICE_UPDATED,
        transaction,
      });

      return { updateResult, mealSessionId: updatedNotice.mealSessionId };
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.NOTICE,
      action: RealtimeAction.UPDATED,
      tenantId,
      mealSessionId: result.mealSessionId,
    });

    return result.updateResult;
  }

  async delete(id: number, tenantId: number, userId: number) {
    const notice = await sequelize.transaction(async (transaction) => {
      const notice = await this.findById(id, tenantId, transaction);

      await noticeRepository.delete(
        { id, tenantId },
        { force: true, transaction },
      );
      await notificationService.notifyActiveMembers({
        eventKey: `notice:${id}:deleted`,
        tenantId,
        mealSessionId: notice.mealSessionId,
        createdBy: userId,
        title: "Notice Deleted",
        message: `The notice "${notice.title}" was deleted.`,
        type: Notification.NOTICE_DELETED,
        transaction,
      });

      return notice;
    });

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.NOTICE,
      action: RealtimeAction.DELETED,
      tenantId,
      mealSessionId: notice.mealSessionId,
    });
    return null;
  }
}

export const noticeService = new NoticeService();
