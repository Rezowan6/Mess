import sequelize from "@/configs/db.js";
import { MemberRole } from "@/constans/index.js";
import { settlementRepository } from "@/modules/settlement/settlement.repository.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";
import { auditLogService } from "@/modules/auditLog/auditLog.service.js";
import { Notification } from "@/modules/notification/notification.interface.js";
import { notificationService } from "@/modules/notification/notification.service.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { logger } from "@/utils/logger.js";
import { UniqueConstraintError, type Transaction } from "sequelize";
import type { SettlementStatus } from "@/modules/settlement/settlement.interface.js";
import type { SettlementConfirmation } from "./settlementConfirmation.model.js";
import type {
  IMarkSettlementPaidInput,
  ISettlementConfirmationContext,
  ISettlementConfirmationNoteInput,
  ISettlementConfirmationPagination,
  ISettlementConfirmationReasonInput,
  SettlementConfirmationAction,
  SettlementConfirmationStatus,
  SettlementPartyRole,
} from "./settlementConfirmation.interface.js";
import { settlementConfirmationRepository } from "./settlementConfirmation.repository.js";

interface IConfirmationOperation {
  action: SettlementConfirmationAction;
  status: SettlementConfirmationStatus;
  requiredRole?: SettlementPartyRole;
  requiredContextRole?: MemberShipRole;
  allowedSettlementStatuses: SettlementStatus[];
  nextSettlementStatus: SettlementStatus;
  note: string | null;
  transactionReference?: string;
  reason?: string;
  auditAction:
    | "SETTLEMENT_PAID"
    | "SETTLEMENT_CONFIRMED"
    | "SETTLEMENT_DISPUTED";
}

interface ICommittedConfirmation {
  confirmation: SettlementConfirmation;
  settlementId: string;
  tenantId: number;
  mealSessionId: number;
  payerId: number;
  payeeId: number;
  actorId: number;
  partyRole: SettlementPartyRole;
  action: SettlementConfirmationAction;
  status: SettlementConfirmationStatus;
  settlementStatus: SettlementStatus;
}

const isManagerOrAdmin = (role: ISettlementConfirmationContext["role"]) =>
  role === MemberRole.ADMIN || role === MemberRole.MANAGER;

const isSettlementParty = (
  settlement: { payerId: number; payeeId: number },
  userId: number,
) => settlement.payerId === userId || settlement.payeeId === userId;

const resolvePartyRole = (
  settlement: { payerId: number; payeeId: number },
  userId: number,
): SettlementPartyRole => {
  if (settlement.payerId === userId) return "PAYER";
  if (settlement.payeeId === userId) return "PAYEE";
  throw new ApiError(403, "Only a settlement party can submit this action.");
};

const validateSettlementId = (id: string): void => {
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9_223_372_036_854_775_807n) {
    throw new ApiError(400, "Invalid settlement ID.");
  }
};

class SettlementConfirmationService {
  private serializeConfirmation(confirmation: SettlementConfirmation) {
    return {
      id: String(confirmation.id),
      tenantId: confirmation.tenantId,
      settlementId: String(confirmation.settlementId),
      userId: confirmation.userId,
      partyRole: confirmation.partyRole,
      action: confirmation.action,
      status: confirmation.status,
      note: confirmation.note,
      confirmedAt: confirmation.confirmedAt,
      createdAt: confirmation.createdAt,
      updatedAt: confirmation.updatedAt,
      ...(confirmation.user && {
        user: {
          id: confirmation.user.id,
          name: confirmation.user.name,
          email: confirmation.user.email,
          avatar: confirmation.user.avatar,
        },
      }),
    };
  }

  private async findSettlement(
    settlementId: string,
    context: ISettlementConfirmationContext,
    transaction?: Transaction,
  ) {
    validateSettlementId(settlementId);

    return settlementRepository.findOneWithOptions({
      where: {
        id: settlementId,
        tenantId: context.tenantId,
        mealSessionId: context.mealSessionId,
      },
      ...(transaction && {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }),
    });
  }

  private async submitAction(
    settlementId: string,
    context: ISettlementConfirmationContext,
    operation: IConfirmationOperation,
  ) {
    validateSettlementId(settlementId);

    let committed: ICommittedConfirmation;
    try {
      committed = await sequelize.transaction(async (transaction) => {
        const settlement = await this.findSettlement(
          settlementId,
          context,
          transaction,
        );

        if (!settlement) {
          throw new ApiError(404, "Settlement not found.");
        }

        if (
          operation.requiredContextRole &&
          context.role !== operation.requiredContextRole
        ) {
          throw new ApiError(
            403,
            "Only an authorized admin can approve this payment.",
          );
        }

        const partyRole = resolvePartyRole(settlement, context.userId);
        if (operation.requiredRole && partyRole !== operation.requiredRole) {
          throw new ApiError(
            403,
            `Only the settlement ${operation.requiredRole.toLowerCase()} can submit this action.`,
          );
        }

        const duplicate =
          await settlementConfirmationRepository.findBySettlementAndUser(
            settlementId,
            context.tenantId,
            context.userId,
            operation.action,
            transaction,
          );
        if (duplicate) {
          throw new ApiError(
            409,
            "This confirmation action was already submitted.",
          );
        }

        if (!operation.allowedSettlementStatuses.includes(settlement.status)) {
          throw new ApiError(
            409,
            `This action is not allowed while the settlement is ${settlement.status}.`,
          );
        }

        const now = new Date();
        const confirmation =
          await settlementConfirmationRepository.createConfirmation(
            {
              tenantId: context.tenantId,
              settlementId,
              userId: context.userId,
              partyRole,
              action: operation.action,
              status: operation.status,
              note: operation.reason ?? operation.note,
              ipAddress: context.ipAddress,
              userAgent: context.userAgent,
              confirmedAt: operation.status === "PENDING" ? null : now,
            },
            transaction,
          );

        const previousStatus = settlement.status;
        const updates: Record<string, unknown> = {
          status: operation.nextSettlementStatus,
        };

        if (operation.action === "MARKED_PAID") {
          updates.paidAt = now;
          if (operation.transactionReference !== undefined) {
            updates.transactionReference =
              operation.transactionReference.trim() || null;
          }
        }

        if (
          operation.action === "REJECTED" ||
          operation.action === "DISPUTED"
        ) {
          updates.disputedBy = context.userId;
          updates.disputedAt = now;
          updates.disputeReason = operation.reason;
        }

        if (operation.action === "CONFIRMED_RECEIVED") {
          updates.resolvedAt = now;
        }

        await settlement.update(updates, { transaction });

        await auditLogService.createAuditLog(
          {
            tenantId: context.tenantId,
            actorId: context.userId,
            action: operation.auditAction,
            entityType: "SETTLEMENT",
            entityId: String(settlement.id),
            oldValues: { status: previousStatus },
            newValues: {
              status: operation.nextSettlementStatus,
              confirmationAction: operation.action,
              partyRole,
            },
            requestId: context.requestId,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
          transaction,
        );

        return {
          confirmation,
          settlementId: String(settlement.id),
          tenantId: settlement.tenantId,
          mealSessionId: settlement.mealSessionId,
          payerId: settlement.payerId,
          payeeId: settlement.payeeId,
          actorId: context.userId,
          partyRole,
          action: operation.action,
          status: operation.status,
          settlementStatus: operation.nextSettlementStatus,
        };
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "This confirmation action was already submitted.",
        );
      }
      throw error;
    }

    await this.dispatchPostCommit(committed);
    return this.serializeConfirmation(committed.confirmation);
  }

  private async dispatchPostCommit(
    result: ICommittedConfirmation,
  ): Promise<void> {
    const payload = {
      resource: RealtimeResource.SETTLEMENT,
      action: RealtimeAction.UPDATED,
      tenantId: result.tenantId,
      mealSessionId: result.mealSessionId,
      settlementId: result.settlementId,
      status: result.settlementStatus,
    };

    for (const userId of new Set([result.payerId, result.payeeId])) {
      try {
        socketService.emitToTenantUser(
          result.tenantId,
          userId,
          SocketEvent.DATA_UPDATED,
          payload,
        );
      } catch (error) {
        logger.error(
          {
            error,
            tenantId: result.tenantId,
            userId,
            settlementId: result.settlementId,
          },
          "Settlement confirmation socket event failed",
        );
      }
    }

    const recipientId =
      result.actorId === result.payerId ? result.payeeId : result.payerId;
    const message = `Settlement ${result.settlementId} is now ${result.settlementStatus.toLowerCase().replaceAll("_", " ")}.`;

    try {
      await notificationService.create({
        tenantId: result.tenantId,
        mealSessionId: result.mealSessionId,
        userId: recipientId,
        createdBy: result.actorId,
        title: "Settlement Updated",
        message,
        type: Notification.SETTLEMENT_UPDATED,
      });
    } catch (error) {
      logger.error(
        {
          error,
          tenantId: result.tenantId,
          userId: recipientId,
          settlementId: result.settlementId,
        },
        "Settlement confirmation notification failed",
      );
    }
  }

  async markSettlementAsPaid(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: IMarkSettlementPaidInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "MARKED_PAID",
      status: "PENDING",
      requiredRole: "PAYER",
      allowedSettlementStatuses: ["PENDING"],
      nextSettlementStatus: "AWAITING_CONFIRMATION",
      note: input.note?.trim() || null,
      ...(input.transactionReference !== undefined && {
        transactionReference: input.transactionReference,
      }),
      auditAction: "SETTLEMENT_PAID",
    });
  }

  async confirmSettlementReceived(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: ISettlementConfirmationNoteInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "CONFIRMED_RECEIVED",
      status: "CONFIRMED",
      requiredRole: "PAYEE",
      allowedSettlementStatuses: ["AWAITING_CONFIRMATION"],
      nextSettlementStatus: "COMPLETED",
      note: input.note?.trim() || null,
      auditAction: "SETTLEMENT_CONFIRMED",
    });
  }

  async approveManagerPayment(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: ISettlementConfirmationNoteInput,
  ) {
    const settlement = await this.findSettlement(settlementId, context);
    if (!settlement) {
      throw new ApiError(404, "Settlement not found.");
    }
    if (settlement.memberId !== settlement.payerId) {
      throw new ApiError(
        403,
        "This settlement is not a manager approval request.",
      );
    }

    return this.submitAction(settlementId, context, {
      action: "ADMIN_APPROVED",
      status: "CONFIRMED",
      requiredRole: "PAYEE",
      requiredContextRole: MemberRole.ADMIN,
      allowedSettlementStatuses: ["AWAITING_CONFIRMATION"],
      nextSettlementStatus: "COMPLETED",
      note: input.note?.trim() || null,
      auditAction: "SETTLEMENT_CONFIRMED",
    });
  }

  async rejectSettlementConfirmation(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: ISettlementConfirmationReasonInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "REJECTED",
      status: "REJECTED",
      requiredRole: "PAYEE",
      allowedSettlementStatuses: ["AWAITING_CONFIRMATION"],
      nextSettlementStatus: "DISPUTED",
      note: input.reason,
      reason: input.reason,
      auditAction: "SETTLEMENT_DISPUTED",
    });
  }

  async disputeSettlement(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: ISettlementConfirmationReasonInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "DISPUTED",
      status: "DISPUTED",
      allowedSettlementStatuses: ["PENDING", "PAID", "AWAITING_CONFIRMATION"],
      nextSettlementStatus: "DISPUTED",
      note: input.reason,
      reason: input.reason,
      auditAction: "SETTLEMENT_DISPUTED",
    });
  }

  private async assertCanViewSettlement(
    settlementId: string,
    context: ISettlementConfirmationContext,
  ) {
    const settlement = await this.findSettlement(settlementId, context);
    if (!settlement) {
      throw new ApiError(404, "Settlement not found.");
    }

    if (
      !isManagerOrAdmin(context.role) &&
      !isSettlementParty(settlement, context.userId)
    ) {
      throw new ApiError(
        403,
        "You cannot view this settlement's confirmations.",
      );
    }

    return settlement;
  }

  async getSettlementConfirmations(
    settlementId: string,
    context: ISettlementConfirmationContext,
    pagination: ISettlementConfirmationPagination,
  ) {
    await this.assertCanViewSettlement(settlementId, context);
    const result = await settlementConfirmationRepository.findBySettlementId(
      settlementId,
      context.tenantId,
      context.mealSessionId,
      pagination,
    );
    return {
      ...result,
      data: result.data.map((record) => this.serializeConfirmation(record)),
    };
  }

  async getMySettlementConfirmations(
    context: ISettlementConfirmationContext,
    pagination: ISettlementConfirmationPagination,
  ) {
    const result = await settlementConfirmationRepository.findUserConfirmations(
      context.tenantId,
      context.mealSessionId,
      context.userId,
      pagination,
    );
    return {
      ...result,
      data: result.data.map((record) => this.serializeConfirmation(record)),
    };
  }

  async getSettlementConfirmationById(
    id: string,
    context: ISettlementConfirmationContext,
  ) {
    const confirmation =
      await settlementConfirmationRepository.findSettlementConfirmationById(
        id,
        context.tenantId,
        context.mealSessionId,
      );

    if (!confirmation) {
      throw new ApiError(404, "Settlement confirmation not found.");
    }

    const settlement = await this.assertCanViewSettlement(
      confirmation.settlementId,
      context,
    );
    if (
      !isManagerOrAdmin(context.role) &&
      !isSettlementParty(settlement, context.userId)
    ) {
      throw new ApiError(403, "You cannot view this settlement confirmation.");
    }

    return this.serializeConfirmation(confirmation);
  }
}

export const settlementConfirmationService =
  new SettlementConfirmationService();
