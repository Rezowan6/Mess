import sequelize from "@/configs/db.js";
import { createHash } from "node:crypto";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { ApiError } from "@/utils/ApiError.js";
import { getAppDate, isWithinHours } from "@/utils/date.util.js";
import { Transaction, where } from "sequelize";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { partyExpenseMemberRepository } from "../PartyExpenseMember/partyExpenseMember.repository.js";
import { membershipRepository } from "../tenantMembership/tenantMembership.repository.js";
import { ICreatePartyExpenseDto } from "./partyExpense.interface.js";
import { partyExpenseRepository } from "./partyExpense.repository.js";
import { notificationService } from "../notification/notification.service.js";
import { Notification } from "../notification/notification.interface.js";
import { logger } from "@/utils/logger.js";
import { allocateMoneyCents, formatMoneyCents } from "./partyExpense.money.js";

class PartyExpenseService {
  private getUpdateNotificationEventKey(
    partyExpenseId: number,
    amount: number,
    description: string | null | undefined,
    memberIds: number[],
  ): string {
    const payloadHash = createHash("sha256")
      .update(
        JSON.stringify({ amount, description: description ?? null, memberIds }),
      )
      .digest("hex")
      .slice(0, 24);

    return `party-expense-updated:${partyExpenseId}:${payloadHash}`;
  }

  private async syncMembers({
    tenantId,
    partyExpenseId,
    memberAmountsCents,
    memberIds,
    transaction,
  }: {
    tenantId: number;
    partyExpenseId: number;
    memberAmountsCents: number[];
    memberIds: number[];
    transaction: Transaction;
  }) {
    if (!memberIds.length) {
      throw new ApiError(400, "At least one member is required.");
    }

    const uniqueMemberIds = [...new Set(memberIds)];

    const activeMembers = await membershipRepository.findActiveUsersByIds(
      tenantId,
      uniqueMemberIds,
    );
    const activeUserIds = new Set(activeMembers.map((member) => member.userId));

    if (uniqueMemberIds.some((id) => !activeUserIds.has(id))) {
      throw new ApiError(
        403,
        "One or more members do not belong to this tenant.",
      );
    }

    await partyExpenseMemberRepository.delete(
      { partyExpenseId },
      { force: true, transaction },
    );

    await partyExpenseMemberRepository.bulkCreate(
      uniqueMemberIds.map((memberId, index) => ({
        partyExpenseId,
        memberId,
        amount: Number(formatMoneyCents(memberAmountsCents[index]!)),
      })),
      {
        transaction,
        validate: true,
      },
    );
  }

  async create(data: ICreatePartyExpenseDto, memberIds: number[]) {
    const { tenantId, mealSessionId, amount, createdBy } = data;
    const transaction = await sequelize.transaction();

    await mealSessionRepository.ensureSessionOpen(
      tenantId,
      mealSessionId,
      transaction,
    );

    try {
      const partyExpense = await partyExpenseRepository.createWithOptions(
        { ...data, date: getAppDate() },
        { transaction },
      );

      const uniqueMemberIds = [...new Set(memberIds)];
      const memberAmountsCents = allocateMoneyCents(
        amount,
        uniqueMemberIds.length,
      );

      await this.syncMembers({
        tenantId,
        partyExpenseId: partyExpense.id,
        memberAmountsCents,
        memberIds: uniqueMemberIds,
        transaction,
      });

      await transaction.commit();

      socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
        resource: RealtimeResource.PARTY_EXPENSE,
        action: RealtimeAction.CREATED,
        tenantId: tenantId,
        mealSessionId: mealSessionId,
      });

      try {
        await notificationService.createMany({
          eventKeyPrefix: `party-expense-created:${partyExpense.id}`,
          tenantId,
          userIds: uniqueMemberIds,
          createdBy,
          mealSessionId,
          title: "Party Expense Added",
          message: "A party expense has been added to your account.",
          messageByUserId: (userId) => {
            const index = uniqueMemberIds.indexOf(userId);
            return `A party expense of ৳ ${formatMoneyCents(memberAmountsCents[index]!)} has been added to your account.`;
          },
          type: Notification.PARTY_EXPENSE_ADDED,
        });
      } catch (error) {
        logger.error(
          { error, tenantId, partyExpenseId: partyExpense.id },
          "Party expense added notifications enqueue failed",
        );
      }

      return partyExpense;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async update(
    {
      id,
      tenantId,
      createdBy,
      mealSessionId,
    }: {
      id: number;
      tenantId: number;
      createdBy: number;
      mealSessionId: number;
    },
    data: ICreatePartyExpenseDto,
    memberIds: number[],
  ) {
    const transaction = await sequelize.transaction();

    await mealSessionRepository.ensureSessionOpen(
      tenantId,
      mealSessionId,
      transaction,
    );

    try {
      const partyExpense = await partyExpenseRepository.findOne({
        id,
        tenantId,
        mealSessionId,
      });

      if (!partyExpense) {
        throw new ApiError(404, "Party expense not found.");
      }

      if (!isWithinHours(partyExpense.createdAt, 24)) {
        throw new ApiError(
          409,
          "This party record can only be updated within 24 hours of creation.",
        );
      }

      await partyExpenseRepository.update(
        { id, tenantId, mealSessionId },
        {
          amount: data.amount,
          description: data.description ?? null,
        },
        { transaction },
      );
      const uniqueMemberIds = [...new Set(memberIds)];
      const memberAmountsCents = allocateMoneyCents(
        data.amount,
        uniqueMemberIds.length,
      );

      await this.syncMembers({
        tenantId,
        partyExpenseId: partyExpense.id,
        memberAmountsCents,
        memberIds: uniqueMemberIds,
        transaction,
      });

      await transaction.commit();

      socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
        resource: RealtimeResource.PARTY_EXPENSE,
        action: RealtimeAction.UPDATED,
        tenantId: tenantId,
        mealSessionId: mealSessionId,
      });

      try {
        await notificationService.createMany({
          eventKeyPrefix: this.getUpdateNotificationEventKey(
            partyExpense.id,
            data.amount,
            data.description,
            uniqueMemberIds,
          ),
          tenantId,
          userIds: uniqueMemberIds,
          createdBy,
          mealSessionId,
          title: "Party Expense Updated",
          message: "Your party expense share has been updated.",
          messageByUserId: (userId) => {
            const index = uniqueMemberIds.indexOf(userId);
            return `Your party expense share has been updated to ৳ ${formatMoneyCents(memberAmountsCents[index]!)}.`;
          },
          type: Notification.PARTY_EXPENSE_UPDATED,
        });
      } catch (error) {
        logger.error(
          { error, tenantId, partyExpenseId: partyExpense.id },
          "Party expense updated notifications enqueue failed",
        );
      }

      return null;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async getAll({
    tenantId,
    mealSessionId,
    query,
  }: {
    tenantId: number;
    mealSessionId: number;
    query: IPaginationQuery;
  }) {
    const partyExpenses = await partyExpenseRepository.getAll(
      tenantId,
      mealSessionId,
      query,
    );

    if (!partyExpenses) {
      throw new ApiError(404, "Party expenses not found.");
    }

    return partyExpenses;
  }

  async getMembers({
    id,
    tenantId,
    mealSessionId,
    search,
  }: {
    id: number;
    tenantId: number;
    mealSessionId: number;
    search?: string;
  }) {
    const partyExpense = await partyExpenseRepository.findOne({
      id,
      tenantId,
      mealSessionId,
    });

    if (!partyExpense) {
      throw new ApiError(404, "Party expense not found.");
    }

    const members = await partyExpenseMemberRepository.getByPartyExpenseId(id);
    const normalizedSearch = search?.trim().toLowerCase();

    if (!normalizedSearch) {
      return members;
    }

    return members.filter((partyExpenseMember) => {
      const member = partyExpenseMember.get("member") as {
        name?: string;
        email?: string;
      } | null;

      return [member?.name, member?.email].some((value) =>
        value?.toLowerCase().includes(normalizedSearch),
      );
    });
  }

  async delete({
    id,
    tenantId,
    createdBy,
    mealSessionId,
  }: {
    id: number;
    tenantId: number;
    createdBy: number;
    mealSessionId: number;
  }) {
    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    const partyExpense = await partyExpenseRepository.findOne({
      id,
      tenantId,
      mealSessionId,
    });

    if (!partyExpense) {
      throw new ApiError(404, "Party expense not found.");
    }

    if (!isWithinHours(partyExpense.createdAt, 24)) {
      throw new ApiError(
        409,
        "This party record can only be deleted within 24 hours of creation.",
      );
    }

    const transaction = await sequelize.transaction();

    let memberIds: number[];

    try {
      const members = await partyExpenseMemberRepository.findAll({
        where: { partyExpenseId: id },
        attributes: ["memberId"],
        transaction,
      });

      memberIds = [...new Set(members.map((member) => member.memberId))];

      // Child records permanent-delete
      await partyExpenseMemberRepository.delete(
        { partyExpenseId: id },
        { transaction, force: true },
      );

      // Parent record permanent-delete
      await partyExpenseRepository.delete(
        { id, tenantId, mealSessionId },
        { transaction, force: true },
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    socketService.emitToTenant(tenantId, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.PARTY_EXPENSE,
      action: RealtimeAction.DELETED,
      tenantId,
      mealSessionId,
    });

    try {
      await notificationService.createMany({
        eventKeyPrefix: `party-expense-deleted:${id}`,
        tenantId,
        userIds: memberIds,
        createdBy,
        mealSessionId,
        title: "Party Expense Deleted",
        message:
          "A party expense associated with your account has been deleted.",
        type: Notification.PARTY_EXPENSE_DELETED,
      });
    } catch (error) {
      logger.error(
        { error, tenantId, partyExpenseId: id },
        "Party expense deleted notifications enqueue failed",
      );
    }

    return null;
  }
}

export const partyExpenseService = new PartyExpenseService();
