import sequelize from "@/configs/db.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { getDateBeforeDays, isWithinHours } from "@/utils/date.util.js";
import { logger } from "@/utils/logger.js";
import { UniqueConstraintError } from "sequelize";
import { Notification } from "../notification/notification.interface.js";
import { notificationService } from "../notification/notification.service.js";
import { membershipRepository } from "../tenantMembership/tenantMembership.repository.js";
import {
  ICreateKhalaBillDto,
  IDeleteKhalaBillDto,
  IGetBYIdKhalaBill,
  IGetKhalaBills,
  IRestoreKhalaBillDto,
  IUpdateKhalaBillDto,
  khalaBillStatus,
} from "./khalaBill.interface.js";
import { khalaBillRepository } from "./khalaBill.repository.js";

class KhalaBillService {
  async getMemberKhalaBills(input: IGetKhalaBills) {
    return khalaBillRepository.getMemberKhalaBills(input);
  }

  async getById(input: IGetBYIdKhalaBill) {
    return khalaBillRepository.getByIdMemberKhalaBill(input);
  }

  async getDeletedKhalaBills(tenantId: number) {
    return khalaBillRepository.getDeletedKhalaBills(tenantId);
  }

  async create(data: ICreateKhalaBillDto) {
    const { tenantId, userId, month, year, amount, paymentMethod, createdBy } =
      data;

    const result = await sequelize
      .transaction(async (transaction) => {
        const isMember = await membershipRepository.exists({
          tenantId,
          userId,
          status: "active",
        });

        if (!isMember) {
          throw new ApiError(404, "Member not found in this mess.");
        }

        const existing = await khalaBillRepository.findOneWithOptions({
          where: { tenantId, userId, month, year },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (existing) {
          throw new ApiError(
            409,
            "A khala bill already exists for this member and month.",
          );
        }

        return khalaBillRepository.createWithOptions(
          {
            tenantId,
            userId,
            month,
            year,
            amount,
            paymentMethod,
            createdBy,
            status: khalaBillStatus.paid,
          },
          { transaction },
        );
      })
      .catch((error: unknown) => {
        if (error instanceof UniqueConstraintError) {
          throw new ApiError(
            409,
            "A khala bill already exists for this member and month.",
          );
        }

        throw error;
      });

    socketService.emitToTenantUser(tenantId, userId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.KHALA_BILL,
      action: RealtimeAction.CREATED,
      tenantId,
      userId,
    });

    try {
      await notificationService.create({
        tenantId,
        userId,
        createdBy,
        mealSessionId: null,
        title: "Khala-bill Added",
        message: `Your khala bill of ৳ ${Number(result.amount).toFixed(2)} for ${month}/${year} has been added to your account.`,
        type: Notification.KHALA_BILL_ADDED,
      });
    } catch (error) {
      logger.error(
        { error, tenantId, userId },
        "Khala-bill create notification creation failed",
      );
    }

    return null;
  }

  async update(data: IUpdateKhalaBillDto) {
    const { id, tenantId, createdBy, amount, status } = data;

    const changed = await sequelize.transaction(async (transaction) => {
      const bill = await khalaBillRepository.findOneWithOptions({
        where: { id, tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!bill) {
        throw new ApiError(404, "Khala bill not found.");
      }

      if (!isWithinHours(bill.createdAt, 24)) {
        throw new ApiError(
          409,
          "This khala bill can only be updated within 24 hours of creation.",
        );
      }

      const oldAmount = Number(bill.amount);
      const oldStatus = bill.status;

      const updates: {
        amount?: number;
        status?: typeof bill.status;
      } = {};

      if (amount !== undefined && amount !== oldAmount) {
        updates.amount = amount;
      }

      if (status !== undefined && status !== oldStatus) {
        updates.status = status;
      }

      if (Object.keys(updates).length === 0) {
        return null;
      }

      await khalaBillRepository.update({ id, tenantId }, updates, {
        transaction,
      });

      return {
        userId: bill.userId,
        month: bill.month,
        year: bill.year,
        oldAmount,
        newAmount: updates.amount ?? oldAmount,
        oldStatus,
        newStatus: updates.status ?? oldStatus,
      };
    });

    if (!changed) {
      return null;
    }

    const { userId, month, year, oldAmount, newAmount, oldStatus, newStatus } =
      changed;

    socketService.emitToTenantUser(tenantId, userId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.KHALA_BILL,
      action: RealtimeAction.UPDATED,
      tenantId,
      userId,
    });

    try {
      const message =
        oldAmount !== newAmount
          ? `Your khala bill for ${month}/${year} has changed from ৳ ${oldAmount.toFixed(2)} to ৳ ${newAmount.toFixed(2)}.`
          : `Your khala bill status for ${month}/${year} changed from ${oldStatus} to ${newStatus}.`;

      await notificationService.create({
        tenantId,
        userId,
        createdBy,
        mealSessionId: null,
        title: "Khala-bill Updated",
        message,
        type: Notification.KHALA_BILL_UPDATED,
      });
    } catch (error) {
      logger.error(
        { error, tenantId, userId },
        "Khala-bill update notification creation failed",
      );
    }

    return null;
  }

  async delete(data: IDeleteKhalaBillDto) {
    const { id, tenantId, createdBy } = data;

    const deleted = await sequelize.transaction(async (transaction) => {
      const bill = await khalaBillRepository.findOneWithOptions({
        where: { id, tenantId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!bill) {
        throw new ApiError(404, "Khala bill not found.");
      }

      if (!isWithinHours(bill.createdAt, 24)) {
        throw new ApiError(
          409,
          "This khala bill can only be deleted within 24 hours of creation.",
        );
      }

      await khalaBillRepository.delete({ id, tenantId }, { transaction });

      return {
        userId: bill.userId,
        month: bill.month,
        year: bill.year,
        amount: Number(bill.amount),
      };
    });

    const { userId, month, year, amount } = deleted;

    socketService.emitToTenantUser(tenantId, userId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.KHALA_BILL,
      action: RealtimeAction.DELETED,
      tenantId,
      userId,
    });

    try {
      await notificationService.create({
        tenantId,
        userId,
        createdBy,
        mealSessionId: null,
        title: "Khala-bill Removed",
        message: `Your khala bill of ৳ ${amount.toFixed(2)} for ${month}/${year} has been removed.`,
        type: Notification.KHALA_BILL_DELETED,
      });
    } catch (error) {
      logger.error(
        { error, tenantId, userId },
        "Khala-bill delete notification creation failed",
      );
    }

    return null;
  }

  async restore(data: IRestoreKhalaBillDto) {
    const { id, tenantId, createdBy } = data;

    const restored = await sequelize
      .transaction(async (transaction) => {
        const bill = await khalaBillRepository.findByIdIncludingDeleted(
          { id, tenantId },
          transaction,
        );

        if (!bill) {
          throw new ApiError(404, "Khala bill not found.");
        }

        if (!bill.deletedAt) {
          throw new ApiError(409, "This khala bill is not deleted.");
        }

        if (!isWithinHours(bill.createdAt, 24)) {
          throw new ApiError(
            409,
            "This khala bill can only be restored within 24 hours of creation.",
          );
        }

        const duplicate = await khalaBillRepository.findOneWithOptions({
          where: {
            tenantId,
            userId: bill.userId,
            month: bill.month,
            year: bill.year,
          },
          transaction,
        });

        if (duplicate) {
          throw new ApiError(
            409,
            "A khala bill already exists for this member and month.",
          );
        }

        await khalaBillRepository.restore({ id, tenantId }, { transaction });

        return {
          userId: bill.userId,
          month: bill.month,
          year: bill.year,
          amount: Number(bill.amount),
        };
      })
      .catch((error: unknown) => {
        if (error instanceof UniqueConstraintError) {
          throw new ApiError(
            409,
            "A khala bill already exists for this member and month.",
          );
        }

        throw error;
      });

    const { userId, month, year, amount } = restored;

    socketService.emitToTenantUser(tenantId, userId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.KHALA_BILL,
      action: RealtimeAction.RESTORED,
      tenantId,
      userId,
    });

    try {
      await notificationService.create({
        tenantId,
        userId,
        createdBy,
        mealSessionId: null,
        title: "Khala-bill Restored",
        message: `Your khala bill of ৳ ${amount.toFixed(2)} for ${month}/${year} has been restored.`,
        type: Notification.KHALA_BILL_RESTORED,
      });
    } catch (error) {
      logger.error(
        { error, tenantId, userId },
        "Khala-bill restore notification creation failed",
      );
    }

    return null;
  }

  async purgeExpiredDeletedKhalaBills(): Promise<number> {
    const cutoffDate = getDateBeforeDays(7);

    return khalaBillRepository.permanentlyDeleteExpiredSoftDeleted(cutoffDate);
  }
}

export const khalaBillService = new KhalaBillService();
