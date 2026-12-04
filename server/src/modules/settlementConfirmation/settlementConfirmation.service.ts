import { MemberRole } from "@/constans/index.js";
import { settlementRepository } from "@/modules/settlement/settlement.repository.js";
import { auditLogService } from "@/modules/auditLog/auditLog.service.js";
import { Notification } from "@/modules/notification/notification.interface.js";
import { notificationService } from "@/modules/notification/notification.service.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import type { User } from "@/modules/user/user.model.js";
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
import { loadSettlementPolicyContext } from "@/modules/settlement/settlement.authority.js";
import {
  checkActor,
  checkTransition,
  getPolicyDenialStatus,
  type SettlementAction,
} from "@/modules/settlement/settlement.policy.js";
import { runSettlementTransaction } from "../settlement/settlement.transaction.js";

interface IConfirmationOperation {
  action: SettlementConfirmationAction;
  status: SettlementConfirmationStatus;
  policyAction: SettlementAction;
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
  extraRecipientIds?: number[];
}

const isManagerOrAdmin = (role: ISettlementConfirmationContext["role"]) =>
  role === MemberRole.ADMIN || role === MemberRole.MANAGER;

const isSettlementParty = (
  settlement: { payerId: number; payeeId: number },
  userId: number,
) => settlement.payerId === userId || settlement.payeeId === userId;

const toUserSummary = (user: Pick<User, "id" | "name" | "avatar">) => ({
  id: user.id,
  name: user.name,
  avatar: user.avatar,
});
// Called only after the policy accepted the actor. A non-payer actor acts for
// the payee side: the payee, or an admin confirming a manager's payment.
const partyRoleOf = (
  settlement: { payerId: number },
  userId: number,
): SettlementPartyRole => (settlement.payerId === userId ? "PAYER" : "PAYEE");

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

      ...(confirmation.settlement && {
        settlement: {
          id: String(confirmation.settlement.id),
          status: confirmation.settlement.status,
          amount: String(confirmation.settlement.amount),
          currency: confirmation.settlement.currency,
          attemptNumber: confirmation.settlement.attemptNumber,
          memberId: confirmation.settlement.memberId,
          payerId: confirmation.settlement.payerId,
          payeeId: confirmation.settlement.payeeId,
          previousAttemptId:
            confirmation.settlement.previousAttemptId == null
              ? null
              : String(confirmation.settlement.previousAttemptId),

          rootSettlementId:
            confirmation.settlement.rootSettlementId == null
              ? null
              : String(confirmation.settlement.rootSettlementId),

          paymentProviderSnapshot:
            confirmation.settlement.paymentProviderSnapshot ?? null,

          accountLast4: confirmation.settlement.accountLast4 ?? null,
          resolutionType: confirmation.settlement.resolutionType ?? null,
          ...(confirmation.settlement.member && {
            member: toUserSummary(confirmation.settlement.member),
          }),
          ...(confirmation.settlement.payer && {
            payer: toUserSummary(confirmation.settlement.payer),
          }),
          ...(confirmation.settlement.payee && {
            payee: toUserSummary(confirmation.settlement.payee),
          }),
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
      committed = await runSettlementTransaction(async (transaction) => {
        const settlement = await this.findSettlement(
          settlementId,
          context,
          transaction,
        );

        if (!settlement) {
          throw new ApiError(404, "Settlement not found.");
        }

        // Who may act comes only from the central policy
        const policyContext = await loadSettlementPolicyContext({
          tenantId: context.tenantId,
          payerId: settlement.payerId,
          payeeId: settlement.payeeId,
          actorId: context.userId,
          actorRole: context.role,
          memberId: settlement.memberId,
          transaction,
        });
        const actorDecision = checkActor(operation.policyAction, policyContext);
        if (!actorDecision.allowed) {
          throw new ApiError(
            getPolicyDenialStatus(actorDecision.code),
            actorDecision.message,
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

        const transition = checkTransition(
          operation.policyAction,
          settlement.status,
        );
        if (!transition.allowed) {
          throw new ApiError(
            getPolicyDenialStatus(transition.code),
            transition.message,
          );
        }

        const partyRole = partyRoleOf(settlement, context.userId);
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
          status: transition.next,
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

        // Both completion paths record who completed it and when
        if (
          operation.action === "CONFIRMED_RECEIVED" ||
          operation.action === "ADMIN_APPROVED"
        ) {
          updates.resolvedAt = now;
          updates.resolvedBy = context.userId;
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
              status: transition.next,
              confirmationAction: operation.action,
              partyRole,
            },
            requestId: context.requestId,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
          transaction,
        );

        let extraRecipientIds: number[] = [];
        if (transition.next === "DISPUTED") {
          const { listActiveResolverCandidates } =
            await import("@/modules/settlement/settlement.authority.js");
          const { getEligibleResolverIds } =
            await import("@/modules/settlement/settlement.policy.js");
          const { resolveSettlementPayerRole } =
            await import("@/modules/settlement/settlement.authority.js");

          const payerRole = await resolveSettlementPayerRole(
            context.tenantId,
            settlement.payerId,
            transaction,
          );
          const candidates = await listActiveResolverCandidates(
            context.tenantId,
            transaction,
          );
          extraRecipientIds = getEligibleResolverIds({
            payerId: settlement.payerId,
            payerRole,
            candidates,
          });
        }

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
          settlementStatus: transition.next,
          extraRecipientIds,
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

    const recipientIds = [
      ...new Set([
        result.payerId,
        result.payeeId,
        ...(result.extraRecipientIds ?? []),
      ]),
    ];

    for (const userId of recipientIds) {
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

    const isDispute = result.settlementStatus === "DISPUTED";
    const title = isDispute ? "Settlement Disputed" : "Settlement Updated";
    const message = isDispute
      ? `Settlement ${result.settlementId} needs review.`
      : `Settlement ${result.settlementId} is now ${result.settlementStatus
          .toLowerCase()
          .replaceAll("_", " ")}.`;

    for (const recipientId of recipientIds) {
      if (recipientId === result.actorId) continue;

      try {
        await notificationService.create({
          tenantId: result.tenantId,
          mealSessionId: result.mealSessionId,
          userId: recipientId,
          createdBy: result.actorId,
          title,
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
  }

  async markSettlementAsPaid(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: IMarkSettlementPaidInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "MARKED_PAID",
      status: "PENDING",
      policyAction: "MARK_PAID",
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
      policyAction: "CONFIRM_RECEIVED",
      note: input.note?.trim() || null,
      auditAction: "SETTLEMENT_CONFIRMED",
    });
  }

  async approveManagerPayment(
    settlementId: string,
    context: ISettlementConfirmationContext,
    input: ISettlementConfirmationNoteInput,
  ) {
    return this.submitAction(settlementId, context, {
      action: "ADMIN_APPROVED",
      status: "CONFIRMED",
      policyAction: "ADMIN_APPROVE",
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
      policyAction: "REJECT",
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
      policyAction: "DISPUTE",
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
