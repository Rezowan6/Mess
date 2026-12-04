import sequelize from "@/configs/db.js";
import { MemberRole } from "@/constans/index.js";
import { auditLogService } from "@/modules/auditLog/auditLog.service.js";
import { monthlyCalculationService } from "@/modules/monthlyCalculation/monthlyCalculation.service.js";
import { Notification } from "@/modules/notification/notification.interface.js";
import { notificationService } from "@/modules/notification/notification.service.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";
import { PaymentProvider } from "@/modules/paymentMethod/paymentMethod.model.js";
import { paymentMethodRepository } from "@/modules/paymentMethod/paymentMethod.repository.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { ApiError } from "@/utils/ApiError.js";
import { logger } from "@/utils/logger.js";
import { UniqueConstraintError, type Transaction } from "sequelize";
import type {
  ICreateSettlementInput,
  IMySettlementListQuery,
  IResolveSettlementDisputeInput,
  ISettlementContext,
  ISettlementListQuery,
  ISettlementScope,
  ISettlementSummaryQuery,
  ISettlementViewer,
  IUpdateSettlementInput,
  SelfServiceAllowedRole,
  SettlementPaymentMethod,
  SettlementStatus,
} from "./settlement.interface.js";
import { settlementRepository } from "./settlement.repository.js";
import type { Settlement } from "./settlement.model.js";
import { getAppDate } from "@/utils/date.util.js";
import {
  getAllowedActionsForSettlements,
  listActiveResolverCandidates,
  loadSettlementPolicyContext,
} from "./settlement.authority.js";
import {
  evaluateSettlementAction,
  getPolicyDenialStatus,
  isResolutionReferenceRequired,
  requiresAdminConfirmation,
  type SettlementAction,
} from "./settlement.policy.js";
import { runSettlementTransaction } from "./settlement.transaction.js";
import { MemberShipRole } from "../tenantMembership/tenantMembership.interface.js";

const MAX_SETTLEMENT_CENTS = 9_999_999_999n;
const SENSITIVE_KEY_PATTERN =
  /password|passphrase|token|secret|credential|authorization|cookie|account|encrypted|privatekey|apikey|accesskey|cardnumber|cvv|pin/i;

const RESOLUTION_LABELS = {
  VERIFIED_COMPLETED: "completed",
  CANCELLED_NO_PAYMENT: "cancelled, no payment",
  REFUNDED_OR_REVERSED: "cancelled, refunded or reversed",
} as const;

const parseCents = (value: unknown, allowNegative = false): bigint => {
  const raw = typeof value === "number" ? String(value) : String(value ?? "");
  const pattern = allowNegative
    ? /^-?\d{1,65}(?:\.\d{1,2})?$/
    : /^\d{1,65}(?:\.\d{1,2})?$/;

  if (!pattern.test(raw)) {
    throw new ApiError(400, "Invalid financial amount.");
  }

  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole = "0", fraction = ""] = unsigned.split(".");
  const cents = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  return negative ? -cents : cents;
};

const formatCents = (cents: bigint): string => {
  const absolute = cents < 0n ? -cents : cents;
  const sign = cents < 0n ? "-" : "";
  return `${sign}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
};

const normalizeOptionalText = (value?: string | null) => value?.trim() || null;

const validateSettlementId = (id: string) => {
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9_223_372_036_854_775_807n) {
    throw new ApiError(400, "Invalid settlement ID.");
  }
};

const redactSnapshot = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(redactSnapshot);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        SENSITIVE_KEY_PATTERN.test(key)
          ? "[REDACTED]"
          : redactSnapshot(nestedValue),
      ]),
    );
  }
  return value;
};

const serializeSettlement = (
  settlement: Settlement,
  allowedActions?: SettlementAction[],
) => {
  return {
    id: String(settlement.id),
    tenantId: settlement.tenantId,
    mealSessionId: settlement.mealSessionId,
    memberId: settlement.memberId,
    payerId: settlement.payerId,
    payeeId: settlement.payeeId,
    attemptNumber: settlement.attemptNumber,
    previousAttemptId:
      settlement.previousAttemptId == null
        ? null
        : String(settlement.previousAttemptId),
    rootSettlementId:
      settlement.rootSettlementId == null
        ? null
        : String(settlement.rootSettlementId),
    amount: String(settlement.amount),
    currency: settlement.currency,
    status: settlement.status,
    paymentMethodId:
      settlement.paymentMethodId == null
        ? null
        : String(settlement.paymentMethodId),
    paymentMethod: settlement.paymentMethod,
    paymentProviderSnapshot: settlement.paymentProviderSnapshot,
    accountLast4: settlement.accountLast4 ?? null,
    transactionReference: settlement.transactionReference,
    note: settlement.note,
    calculationSnapshot: redactSnapshot(settlement.calculationSnapshot),
    balanceBefore:
      settlement.balanceBefore == null
        ? null
        : String(settlement.balanceBefore),
    balanceAfter:
      settlement.balanceAfter == null ? null : String(settlement.balanceAfter),
    initiatedBy: settlement.initiatedBy,
    initiatedAt: settlement.initiatedAt,
    paidAt: settlement.paidAt,
    cancelledBy: settlement.cancelledBy,
    cancelledAt: settlement.cancelledAt,
    cancelReason: settlement.cancelReason,
    disputedBy: settlement.disputedBy,
    disputedAt: settlement.disputedAt,
    disputeReason: settlement.disputeReason,
    resolvedBy: settlement.resolvedBy,
    resolvedAt: settlement.resolvedAt,
    resolutionNote: settlement.resolutionNote,
    resolutionType: settlement.resolutionType,
    resolutionReference: settlement.resolutionReference,
    createdAt: settlement.createdAt,
    updatedAt: settlement.updatedAt,
    ...(allowedActions !== undefined && { allowedActions }),
    ...(settlement.member !== undefined && { member: settlement.member }),
    ...(settlement.payer !== undefined && { payer: settlement.payer }),
    ...(settlement.payee !== undefined && { payee: settlement.payee }),
    ...(settlement.mealSession !== undefined && {
      mealSession: settlement.mealSession,
    }),
    ...(settlement.confirmations !== undefined && {
      confirmations: settlement.confirmations,
    }),
  };
};

interface IPostCommitSettlement {
  settlementId: string;
  tenantId: number;
  mealSessionId: number;
  payerId: number;
  payeeId: number;
  actorId: number;
  status: SettlementStatus;
  title: string;
  message: string;
  notificationType: string;
  action: "created" | "updated";
  extraRecipientIds?: number[];
}

class SettlementService {
  private getScope(context: ISettlementContext): ISettlementScope {
    return {
      tenantId: context.tenantId,
      mealSessionId: context.mealSessionId,
    };
  }

  private validateManager(context: ISettlementContext) {
    if (
      context.role !== MemberRole.ADMIN &&
      context.role !== MemberRole.MANAGER
    ) {
      throw new ApiError(403, "Only tenant managers can manage settlements.");
    }
  }

  private async validateActiveMembers(
    context: ISettlementContext,
    input: ICreateSettlementInput,
    transaction: Transaction,
  ) {
    const userIds = new Set([input.memberId, input.payerId, input.payeeId]);

    for (const userId of userIds) {
      const membership = await membershipRepository.findByActiveUser(
        { tenantId: context.tenantId, userId },
        transaction,
      );
      if (!membership) {
        throw new ApiError(
          400,
          "Settlement members must have active membership in this tenant.",
        );
      }
    }
  }

  private isSameIdempotentRequest(
    existing: Settlement,
    input: ICreateSettlementInput,
    context: ISettlementContext,
  ) {
    return (
      existing.mealSessionId === context.mealSessionId &&
      existing.memberId === input.memberId &&
      existing.payerId === input.payerId &&
      existing.payeeId === input.payeeId &&
      existing.paymentMethod === input.paymentMethod &&
      existing.paymentMethodId === (input.paymentMethodId ?? null) &&
      normalizeOptionalText(existing.transactionReference) ===
        normalizeOptionalText(input.transactionReference) &&
      normalizeOptionalText(existing.note) ===
        normalizeOptionalText(input.note) &&
      (input.amount === undefined ||
        parseCents(existing.amount) === parseCents(input.amount))
    );
  }

  private async createFromCalculation(
    input: ICreateSettlementInput,
    context: ISettlementContext,
    mode: "manager" | "member" = "manager",
  ) {
    if (mode === "manager") {
      this.validateManager(context);

      if (
        requiresAdminConfirmation(context.role) &&
        input.memberId === context.userId &&
        input.payerId === context.userId
      ) {
        const admin = await membershipRepository.findActiveAdmin(
          context.tenantId,
          context.userId,
        );
        if (!admin) {
          throw new ApiError(
            400,
            "An active tenant admin is required for manager payment approval.",
          );
        }

        input = {
          ...input,
          payeeId: admin.userId,
          note: `${input.note?.trim() ?? ""} [ADMIN_APPROVAL_REQUIRED]`.trim(),
        };
      }
    } else {
      const selfServiceAllowedRoles: SelfServiceAllowedRole[] = [
        MemberRole.ADMIN,
        MemberRole.MEMBER,
        MemberRole.KHALA_BILL_MANAGER,
        MemberRole.CURRENT_BILL_MANAGER,
      ];

      if (!selfServiceAllowedRoles.includes(context.role)) {
        throw new ApiError(
          403,
          "Your role is not allowed to create self-service settlements.",
        );
      }

      if (input.memberId !== context.userId) {
        throw new ApiError(
          403,
          "You can only create settlements for yourself.",
        );
      }

      const manager = await membershipRepository.findActiveManager(
        context.tenantId,
        context.userId,
      );
      if (!manager || input.payeeId !== manager.userId) {
        throw new ApiError(
          400,
          "The settlement payee must be an active tenant manager.",
        );
      }
    }

    const identifiers = [
      input.memberId,
      input.payerId,
      input.payeeId,
      context.tenantId,
      context.mealSessionId,
      context.userId,
    ];
    if (
      input.payerId === input.payeeId ||
      identifiers.some(
        (id) => !Number.isSafeInteger(id) || id <= 0 || id > 4_294_967_295,
      ) ||
      context.session.id !== context.mealSessionId ||
      context.session.tenantId !== context.tenantId
    ) {
      throw new ApiError(400, "Invalid settlement parties.");
    }
    if (input.currency !== undefined && input.currency !== "BDT") {
      throw new ApiError(400, "Settlement currency must be BDT.");
    }

    const idempotencyKey =
      normalizeOptionalText(input.idempotencyKey) ??
      `settlement:${context.mealSessionId}:${input.memberId}:a1`;

    const existingByKey = await settlementRepository.findExistingIdempotencyKey(
      context.tenantId,
      idempotencyKey,
    );
    if (existingByKey) {
      if (!this.isSameIdempotentRequest(existingByKey, input, context)) {
        throw new ApiError(
          409,
          "This idempotency key was already used for a different settlement.",
        );
      }
      return {
        settlement: serializeSettlement(existingByKey),
        created: false,
      };
    }

    const calculation =
      await monthlyCalculationService.getCurrentMonthCalculation({
        tenantId: context.tenantId,
        mealSessionId: context.mealSessionId,
        session: context.session,
      });
    const memberCalculation = calculation.members.find(
      (member) => Number(member.userId) === input.memberId,
    );
    if (!memberCalculation) {
      throw new ApiError(
        400,
        "Settlement member is not included in the current monthly calculation.",
      );
    }

    const balanceCents = parseCents(memberCalculation.balance, true);
    if (balanceCents === 0n) {
      throw new ApiError(409, "A settled member has no outstanding balance.");
    }
    if (
      (balanceCents < 0n && input.payerId !== input.memberId) ||
      (balanceCents > 0n && input.payeeId !== input.memberId)
    ) {
      throw new ApiError(
        400,
        "Payer and payee must match the member's calculated balance direction.",
      );
    }

    const amountCents = balanceCents < 0n ? -balanceCents : balanceCents;
    if (amountCents > MAX_SETTLEMENT_CENTS) {
      throw new ApiError(400, "Settlement amount exceeds the supported limit.");
    }
    if (
      input.amount !== undefined &&
      parseCents(input.amount) !== amountCents
    ) {
      throw new ApiError(
        400,
        "Settlement amount must match the current calculated balance.",
      );
    }

    const amount = formatCents(amountCents);
    const calculationSnapshot = {
      source: "MONTHLY_CALCULATION",
      calculatedAt: getAppDate(),
      period: {
        month: context.session.month,
        year: context.session.year,
      },
      member: {
        userId: input.memberId,
        totalMeal: memberCalculation.totalMeal,
        deposit: formatCents(parseCents(memberCalculation.deposit)),
        normalMealCost: formatCents(
          parseCents(memberCalculation.normalMealCost),
        ),
        partyCost: formatCents(parseCents(memberCalculation.partyCost)),
        eggQuantity: memberCalculation.eggQuantity,
        eggCost: formatCents(parseCents(memberCalculation.eggCost)),
        memberCost: formatCents(parseCents(memberCalculation.memberCost)),
        balance: formatCents(balanceCents),
        status: memberCalculation.status,
      },
    };

    let committed: { settlement: Settlement; created: boolean };
    try {
      committed = await runSettlementTransaction(async (transaction) => {
        const session = await settlementRepository.lockMealSession(
          this.getScope(context),
          transaction,
        );
        if (!session) {
          throw new ApiError(404, "Meal session not found.");
        }

        await this.validateActiveMembers(context, input, transaction);

        const existingByKey =
          await settlementRepository.findExistingIdempotencyKey(
            context.tenantId,
            idempotencyKey,
            transaction,
          );
        if (existingByKey) {
          if (!this.isSameIdempotentRequest(existingByKey, input, context)) {
            throw new ApiError(
              409,
              "This idempotency key was already used for a different settlement.",
            );
          }
          return { settlement: existingByKey, created: false };
        }

        const existingMemberSettlement =
          await settlementRepository.findSettlementForMember(
            this.getScope(context),
            input.memberId,
            transaction,
          );
        if (existingMemberSettlement) {
          throw new ApiError(
            409,
            "A settlement already exists for this member and meal session.",
          );
        }

        let linkedPaymentMethod:
          | {
              id: string;
              provider: PaymentProvider;
              accountLast4: string;
            }
          | undefined;
        if (input.paymentMethodId) {
          const paymentMethod =
            await paymentMethodRepository.findOneWithOptions({
              where: {
                id: input.paymentMethodId,
                tenantId: context.tenantId,
                userId: input.payeeId,
                isActive: true,
              },
              attributes: ["id", "provider", "accountLast4"],
              transaction,
            });
          if (!paymentMethod) {
            throw new ApiError(
              400,
              "The selected payment method is not active for the settlement payee.",
            );
          }
          if (paymentMethod.provider !== input.paymentMethod) {
            throw new ApiError(
              400,
              "Payment method does not match the selected payment provider.",
            );
          }
          linkedPaymentMethod = {
            id: String(paymentMethod.id),
            provider: paymentMethod.provider,
            accountLast4: paymentMethod.accountLast4,
          };
        }

        const settlement = await settlementRepository.createWithOptions(
          {
            tenantId: context.tenantId,
            mealSessionId: context.mealSessionId,
            memberId: input.memberId,
            payerId: input.payerId,
            payeeId: input.payeeId,
            amount,
            currency: "BDT",
            status: "PENDING",
            paymentMethodId: linkedPaymentMethod?.id ?? null,
            paymentMethod: input.paymentMethod,
            paymentProviderSnapshot: linkedPaymentMethod?.provider ?? null,
            accountLast4: linkedPaymentMethod?.accountLast4 ?? null,
            transactionReference: normalizeOptionalText(
              input.transactionReference,
            ),
            attemptNumber: 1,
            previousAttemptId: null,
            rootSettlementId: null,
            idempotencyKey,
            note: normalizeOptionalText(input.note),
            calculationSnapshot,
            balanceBefore: formatCents(balanceCents),
            balanceAfter: "0.00",
            initiatedBy: context.userId,
            initiatedAt: new Date(),
          },
          { transaction, validate: true },
        );

        if (settlement.rootSettlementId == null) {
          await settlement.update(
            { rootSettlementId: settlement.id },
            { transaction },
          );
        }

        await auditLogService.createAuditLog(
          {
            tenantId: context.tenantId,
            actorId: context.userId,
            action: "SETTLEMENT_CREATED",
            entityType: "SETTLEMENT",
            entityId: String(settlement.id),
            newValues: {
              status: settlement.status,
              amount,
              currency: "BDT",
              memberId: input.memberId,
              payerId: input.payerId,
              payeeId: input.payeeId,
              paymentMethod: input.paymentMethod,
              mealSessionId: context.mealSessionId,
            },
            requestId: context.requestId,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
          transaction,
        );

        return { settlement, created: true };
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "A settlement already exists for this member and meal session.",
        );
      }
      throw error;
    }

    if (committed.created) {
      await this.dispatchPostCommit({
        settlementId: String(committed.settlement.id),
        tenantId: context.tenantId,
        mealSessionId: context.mealSessionId,
        payerId: committed.settlement.payerId,
        payeeId: committed.settlement.payeeId,
        actorId: context.userId,
        status: committed.settlement.status,
        title: "Settlement Created",
        message: `A settlement of BDT ${amount} has been created.`,
        notificationType: Notification.SETTLEMENT_CREATED,
        action: "created",
      });
    }

    return {
      settlement: serializeSettlement(committed.settlement),
      created: committed.created,
    };
  }

  async createSettlement(
    input: ICreateSettlementInput,
    context: ISettlementContext,
  ) {
    return this.createFromCalculation(input, context);
  }

  async createSettlementFromCalculation(
    input: ICreateSettlementInput,
    context: ISettlementContext,
  ) {
    return this.createFromCalculation(input, context);
  }

  async createSelfServiceSettlement(
    input: ICreateSettlementInput,
    context: ISettlementContext,
  ) {
    const mode = context.role === MemberRole.MANAGER ? "manager" : "member";

    return this.createFromCalculation(input, context, mode);
  }

  async getSettlements(
    scope: ISettlementScope,
    query: ISettlementListQuery,
    viewer?: ISettlementViewer,
  ) {
    const result = await settlementRepository.findSettlements(scope, query);
    const allowed = viewer
      ? await getAllowedActionsForSettlements(
          scope.tenantId,
          viewer,
          result.data,
        )
      : undefined;

    return {
      ...result,
      data: result.data.map((settlement) =>
        serializeSettlement(settlement, allowed?.get(String(settlement.id))),
      ),
    };
  }

  async getMySettlements(
    scope: ISettlementScope,
    viewer: ISettlementViewer,
    query: IMySettlementListQuery,
  ) {
    const result = await settlementRepository.findMySettlements(
      scope,
      viewer.userId,
      query,
    );
    const allowed = await getAllowedActionsForSettlements(
      scope.tenantId,
      viewer,
      result.data,
    );

    return {
      ...result,
      data: result.data.map((settlement) =>
        serializeSettlement(settlement, allowed.get(String(settlement.id))),
      ),
    };
  }

  async getSettlementById(
    id: string,
    scope: ISettlementScope,
    viewer?: ISettlementViewer,
  ) {
    validateSettlementId(id);
    const settlement = await settlementRepository.findSettlementById(id, scope);
    if (!settlement) {
      throw new ApiError(404, "Settlement not found.");
    }

    const allowed = viewer
      ? await getAllowedActionsForSettlements(scope.tenantId, viewer, [
          settlement,
        ])
      : undefined;

    return serializeSettlement(settlement, allowed?.get(String(settlement.id)));
  }

  async getSettlementSummary(
    scope: ISettlementScope,
    query: ISettlementSummaryQuery,
  ) {
    const rows = await settlementRepository.findSettlementSummary(scope, query);
    const statusTotals = Object.fromEntries(
      SETTLEMENT_STATUSES.map((status) => [
        status,
        { count: 0, amount: "0.00" },
      ]),
    ) as Record<SettlementStatus, { count: number; amount: string }>;
    const paymentMethodTotals = Object.fromEntries(
      SETTLEMENT_PAYMENT_METHODS.map((method) => [
        method,
        { count: 0, amount: "0.00" },
      ]),
    ) as Record<SettlementPaymentMethod, { count: number; amount: string }>;

    let totalCount = 0;
    let totalCents = 0n;
    const statusCents = new Map<SettlementStatus, bigint>();
    const methodCents = new Map<SettlementPaymentMethod, bigint>();

    for (const row of rows) {
      const status = String(row.status) as SettlementStatus;
      const paymentMethod = String(
        row.paymentMethod,
      ) as SettlementPaymentMethod;
      const count = Number(row.count);
      const cents = parseCents(row.amount);
      totalCount += count;
      totalCents += cents;

      const statusCount = statusTotals[status];
      statusCount.count += count;
      statusCents.set(status, (statusCents.get(status) ?? 0n) + cents);

      const methodCount = paymentMethodTotals[paymentMethod];
      methodCount.count += count;
      methodCents.set(
        paymentMethod,
        (methodCents.get(paymentMethod) ?? 0n) + cents,
      );
    }

    for (const [status, cents] of statusCents) {
      statusTotals[status].amount = formatCents(cents);
    }
    for (const [method, cents] of methodCents) {
      paymentMethodTotals[method].amount = formatCents(cents);
    }

    return {
      totalCount,
      totalAmount: formatCents(totalCents),
      statusTotals,
      paymentMethodTotals,
    };
  }

  async updateSettlement(
    id: string,
    input: IUpdateSettlementInput,
    context: ISettlementContext,
  ) {
    validateSettlementId(id);
    this.validateManager(context);

    const result = await runSettlementTransaction(async (transaction) => {
      const settlement = await settlementRepository.findSettlementByIdForUpdate(
        id,
        this.getScope(context),
        transaction,
      );
      if (!settlement) {
        throw new ApiError(404, "Settlement not found.");
      }
      if (settlement.status !== "PENDING") {
        throw new ApiError(409, "Only pending settlements can be updated.");
      }

      const updates: IUpdateSettlementInput = {};
      if (input.transactionReference !== undefined) {
        const transactionReference = normalizeOptionalText(
          input.transactionReference,
        );
        if (transactionReference !== settlement.transactionReference) {
          updates.transactionReference = transactionReference;
        }
      }
      if (input.note !== undefined) {
        const note = normalizeOptionalText(input.note);
        if (note !== settlement.note) updates.note = note;
      }

      if (Object.keys(updates).length > 0) {
        await settlement.update(updates, { transaction });
        await auditLogService.createAuditLog(
          {
            tenantId: context.tenantId,
            actorId: context.userId,
            action: "SETTLEMENT_UPDATED",
            entityType: "SETTLEMENT",
            entityId: String(settlement.id),
            oldValues: { status: settlement.status },
            newValues: {
              status: settlement.status,
              updatedFields: Object.keys(updates),
            },
            requestId: context.requestId,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
          transaction,
        );
      }

      return { settlement, changed: Object.keys(updates).length > 0 };
    });

    if (result.changed) {
      await this.dispatchPostCommit({
        settlementId: String(result.settlement.id),
        tenantId: context.tenantId,
        mealSessionId: context.mealSessionId,
        payerId: result.settlement.payerId,
        payeeId: result.settlement.payeeId,
        actorId: context.userId,
        status: result.settlement.status,
        title: "Settlement Updated",
        message: `Settlement ${result.settlement.id} has been updated.`,
        notificationType: Notification.SETTLEMENT_UPDATED,
        action: "updated",
      });
    }

    return serializeSettlement(result.settlement);
  }

  async cancelSettlement(
    id: string,
    reason: string,
    context: ISettlementContext,
  ) {
    validateSettlementId(id);
    this.validateManager(context);
    if (!reason.trim() || reason.length > 2_000) {
      throw new ApiError(400, "A valid cancellation reason is required.");
    }

    const settlement = await runSettlementTransaction(async (transaction) => {
      const record = await settlementRepository.findSettlementByIdForUpdate(
        id,
        this.getScope(context),
        transaction,
      );
      if (!record) {
        throw new ApiError(404, "Settlement not found.");
      }
      if (record.status !== "PENDING") {
        throw new ApiError(
          409,
          "Only pending settlements can be cancelled. Paid or disputed settlements require their dedicated workflow.",
        );
      }

      const oldStatus = record.status;
      await record.update(
        {
          status: "CANCELLED",
          cancelledBy: context.userId,
          cancelledAt: new Date(),
          cancelReason: reason.trim(),
        },
        { transaction },
      );
      await auditLogService.createAuditLog(
        {
          tenantId: context.tenantId,
          actorId: context.userId,
          action: "SETTLEMENT_CANCELLED",
          entityType: "SETTLEMENT",
          entityId: String(record.id),
          oldValues: { status: oldStatus },
          newValues: { status: record.status },
          requestId: context.requestId,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        transaction,
      );
      return record;
    });

    await this.dispatchPostCommit({
      settlementId: String(settlement.id),
      tenantId: context.tenantId,
      mealSessionId: context.mealSessionId,
      payerId: settlement.payerId,
      payeeId: settlement.payeeId,
      actorId: context.userId,
      status: settlement.status,
      title: "Settlement Cancelled",
      message: `Settlement ${settlement.id} has been cancelled.`,
      notificationType: Notification.SETTLEMENT_UPDATED,
      action: "updated",
    });

    return serializeSettlement(settlement);
  }

  async resolveSettlementDispute(
    id: string,
    input: IResolveSettlementDisputeInput,
    context: ISettlementContext,
  ) {
    validateSettlementId(id);

    const reason = input.reason.trim();
    const reference = normalizeOptionalText(input.reference);
    if (!reason || reason.length > 2_000) {
      throw new ApiError(400, "A valid dispute resolution reason is required.");
    }
    if (isResolutionReferenceRequired(input.outcome) && !reference) {
      throw new ApiError(
        400,
        "A reference is required for this resolution outcome.",
      );
    }

    const settlement = await runSettlementTransaction(async (transaction) => {
      const record = await settlementRepository.findSettlementByIdForUpdate(
        id,
        this.getScope(context),
        transaction,
      );
      if (!record) {
        throw new ApiError(404, "Settlement not found.");
      }

      // Authority and state both come from the central policy
      const policyContext = await loadSettlementPolicyContext({
        tenantId: context.tenantId,
        payerId: record.payerId,
        payeeId: record.payeeId,
        actorId: context.userId,
        actorRole: context.role,
        transaction,
      });
      const decision = evaluateSettlementAction({
        action: "RESOLVE_DISPUTE",
        status: record.status,
        outcome: input.outcome,
        context: policyContext,
      });
      if (!decision.allowed) {
        throw new ApiError(
          getPolicyDenialStatus(decision.code),
          decision.message,
        );
      }

      const now = new Date();
      const updates: Partial<Settlement> = {
        status: decision.next,
        resolvedBy: context.userId,
        resolvedAt: now,
        resolutionNote: reason,
        resolutionType: input.outcome,
        resolutionReference: reference,
      };
      if (decision.next === "CANCELLED") {
        updates.cancelledBy = context.userId;
        updates.cancelledAt = now;
        updates.cancelReason = reason;
      }

      await record.update(updates, { transaction });
      await auditLogService.createAuditLog(
        {
          tenantId: context.tenantId,
          actorId: context.userId,
          action: "SETTLEMENT_DISPUTE_RESOLVED",
          entityType: "SETTLEMENT",
          entityId: String(record.id),
          oldValues: { status: "DISPUTED" },
          newValues: {
            status: decision.next,
            outcome: input.outcome,
            reference,
          },
          requestId: context.requestId,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        transaction,
      );
      return record;
    });

    await this.dispatchPostCommit({
      settlementId: String(settlement.id),
      tenantId: context.tenantId,
      mealSessionId: context.mealSessionId,
      payerId: settlement.payerId,
      payeeId: settlement.payeeId,
      actorId: context.userId,
      status: settlement.status,
      title: "Settlement Dispute Resolved",
      message: `Settlement ${settlement.id} dispute resolved: ${RESOLUTION_LABELS[input.outcome]}.`,
      notificationType: Notification.SETTLEMENT_UPDATED,
      action: "updated",
    });

    return serializeSettlement(settlement);
  }

  /**
   * Manual escalation when nobody is eligible to resolve the dispute.
   * It only records the request (audit + notification). The settlement stays
   * DISPUTED and is never resolved automatically.
   */
  async escalateSettlementDispute(
    id: string,
    reason: string,
    context: ISettlementContext,
  ) {
    validateSettlementId(id);

    const normalizedReason = reason.trim();
    if (!normalizedReason || normalizedReason.length > 2_000) {
      throw new ApiError(400, "A valid escalation reason is required.");
    }

    const result = await runSettlementTransaction(async (transaction) => {
      const record = await settlementRepository.findSettlementByIdForUpdate(
        id,
        this.getScope(context),
        transaction,
      );
      if (!record) {
        throw new ApiError(404, "Settlement not found.");
      }

      const policyContext = await loadSettlementPolicyContext({
        tenantId: context.tenantId,
        payerId: record.payerId,
        payeeId: record.payeeId,
        actorId: context.userId,
        actorRole: context.role,
        withResolverCheck: true,
        transaction,
      });
      const decision = evaluateSettlementAction({
        action: "ESCALATE_DISPUTE",
        status: record.status,
        context: policyContext,
      });
      if (!decision.allowed) {
        throw new ApiError(
          getPolicyDenialStatus(decision.code),
          decision.message,
        );
      }

      await auditLogService.createAuditLog(
        {
          tenantId: context.tenantId,
          actorId: context.userId,
          action: "SETTLEMENT_DISPUTE_ESCALATED",
          entityType: "SETTLEMENT",
          entityId: String(record.id),
          oldValues: { status: record.status },
          newValues: {
            status: decision.next,
            reason: normalizedReason,
            requiresManualReview: true,
          },
          requestId: context.requestId,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        transaction,
      );

      const candidates = await listActiveResolverCandidates(
        context.tenantId,
        transaction,
      );

      return {
        record,
        reviewerIds: candidates.map((candidate) => candidate.userId),
      };
    });

    await this.dispatchPostCommit({
      settlementId: String(result.record.id),
      tenantId: context.tenantId,
      mealSessionId: context.mealSessionId,
      payerId: result.record.payerId,
      payeeId: result.record.payeeId,
      actorId: context.userId,
      status: result.record.status,
      title: "Settlement Dispute Needs Manual Review",
      message: `Settlement ${result.record.id} has a dispute with no eligible resolver and needs manual review.`,
      notificationType: Notification.SETTLEMENT_UPDATED,
      action: "updated",
      extraRecipientIds: result.reviewerIds,
    });

    return serializeSettlement(result.record);
  }

  async createNewAttempt(
    previousId: string,
    input: import("./settlement.interface.js").INewSettlementAttemptInput,
    context: ISettlementContext,
  ) {
    validateSettlementId(previousId);

    const clientKey = normalizeOptionalText(input.idempotencyKey);

    let committed: { settlement: Settlement; created: boolean };

    try {
      committed = await runSettlementTransaction(async (transaction) => {
        const session = await settlementRepository.lockMealSession(
          this.getScope(context),
          transaction,
        );
        if (!session) {
          throw new ApiError(404, "Meal session not found.");
        }

        const previous = await settlementRepository.findSettlementByIdForUpdate(
          previousId,
          this.getScope(context),
          transaction,
        );
        if (!previous) {
          throw new ApiError(404, "Settlement not found.");
        }

        const hasMarkedPaid = await settlementRepository.hasMarkedPaid(
          String(previous.id),
          context.tenantId,
          transaction,
        );

        // hasActiveAttempt is NOT passed here on purpose: the idempotency check
        // below must still return the existing attempt when the request is retried.
        const policyContext = await loadSettlementPolicyContext({
          tenantId: context.tenantId,
          payerId: previous.payerId,
          payeeId: previous.payeeId,
          actorId: context.userId,
          actorRole: context.role,
          memberId: previous.memberId,
          newAttempt: {
            previousResolutionType: previous.resolutionType ?? null,
            hasMarkedPaid,
          },
          transaction,
        });
        const decision = evaluateSettlementAction({
          action: "NEW_ATTEMPT",
          status: previous.status,
          context: policyContext,
        });
        if (!decision.allowed) {
          throw new ApiError(
            getPolicyDenialStatus(decision.code),
            decision.message,
          );
        }

        const latest = await settlementRepository.findLatestAttemptForMember(
          this.getScope(context),
          previous.memberId,
          transaction,
        );
        const nextAttemptNumber = (latest?.attemptNumber ?? 1) + 1;

        const idempotencyKey =
          clientKey ??
          `settlement:${context.mealSessionId}:${previous.memberId}:a${nextAttemptNumber}`;

        const existingByKey =
          await settlementRepository.findExistingIdempotencyKey(
            context.tenantId,
            idempotencyKey,
            transaction,
          );
        if (existingByKey) {
          return { settlement: existingByKey, created: false };
        }

        const active = await settlementRepository.findSettlementForMember(
          this.getScope(context),
          previous.memberId,
          transaction,
        );
        if (active) {
          throw new ApiError(
            409,
            "An active settlement already exists for this member and meal session.",
          );
        }

        const calculation =
          await monthlyCalculationService.getCurrentMonthCalculation({
            tenantId: context.tenantId,
            mealSessionId: context.mealSessionId,
            session: context.session,
          });
        const memberCalculation = calculation.members.find(
          (member) => Number(member.userId) === previous.memberId,
        );
        if (!memberCalculation) {
          throw new ApiError(
            400,
            "Settlement member is not included in the current monthly calculation.",
          );
        }

        const balanceCents = parseCents(memberCalculation.balance, true);
        if (balanceCents === 0n) {
          throw new ApiError(
            409,
            "A settled member has no outstanding balance.",
          );
        }

        const amountCents = balanceCents < 0n ? -balanceCents : balanceCents;
        if (amountCents > MAX_SETTLEMENT_CENTS) {
          throw new ApiError(
            400,
            "Settlement amount exceeds the supported limit.",
          );
        }
        const amount = formatCents(amountCents);

        const paymentMethod = input.paymentMethod ?? previous.paymentMethod;
        const paymentMethodId =
          input.paymentMethodId !== undefined
            ? input.paymentMethodId
            : previous.paymentMethodId;

        let linkedPaymentMethod:
          | {
              id: string;
              provider: PaymentProvider;
              accountLast4: string;
            }
          | undefined;

        if (paymentMethodId) {
          const paymentMethodRow =
            await paymentMethodRepository.findOneWithOptions({
              where: {
                id: paymentMethodId,
                tenantId: context.tenantId,
                userId: previous.payeeId,
                isActive: true,
              },
              attributes: ["id", "provider", "accountLast4"],
              transaction,
            });
          if (!paymentMethodRow) {
            throw new ApiError(
              400,
              "The selected payment method is not active for the settlement payee.",
            );
          }
          if (paymentMethodRow.provider !== paymentMethod) {
            throw new ApiError(
              400,
              "Payment method does not match the selected payment provider.",
            );
          }
          linkedPaymentMethod = {
            id: String(paymentMethodRow.id),
            provider: paymentMethodRow.provider,
            accountLast4: paymentMethodRow.accountLast4,
          };
        }

        const rootId = previous.rootSettlementId ?? String(previous.id);
        const calculationSnapshot = {
          source: "MONTHLY_CALCULATION",
          calculatedAt: getAppDate(),
          period: {
            month: context.session.month,
            year: context.session.year,
          },
          previousAttemptId: String(previous.id),
          attemptNumber: nextAttemptNumber,
          member: {
            userId: previous.memberId,
            totalMeal: memberCalculation.totalMeal,
            deposit: formatCents(parseCents(memberCalculation.deposit)),
            normalMealCost: formatCents(
              parseCents(memberCalculation.normalMealCost),
            ),
            partyCost: formatCents(parseCents(memberCalculation.partyCost)),
            eggQuantity: memberCalculation.eggQuantity,
            eggCost: formatCents(parseCents(memberCalculation.eggCost)),
            memberCost: formatCents(parseCents(memberCalculation.memberCost)),
            balance: formatCents(balanceCents),
            status: memberCalculation.status,
          },
        };

        const settlement = await settlementRepository.createWithOptions(
          {
            tenantId: context.tenantId,
            mealSessionId: context.mealSessionId,
            memberId: previous.memberId,
            payerId: previous.payerId,
            payeeId: previous.payeeId,
            amount,
            currency: "BDT",
            status: "PENDING",
            paymentMethodId: linkedPaymentMethod?.id ?? null,
            paymentMethod,
            paymentProviderSnapshot: linkedPaymentMethod?.provider ?? null,
            accountLast4: linkedPaymentMethod?.accountLast4 ?? null,
            transactionReference: null,
            idempotencyKey,
            attemptNumber: nextAttemptNumber,
            previousAttemptId: String(previous.id),
            rootSettlementId: rootId,
            note: normalizeOptionalText(input.note),
            calculationSnapshot,
            balanceBefore: formatCents(balanceCents),
            balanceAfter: "0.00",
            initiatedBy: context.userId,
            initiatedAt: new Date(),
          },
          { transaction, validate: true },
        );

        await auditLogService.createAuditLog(
          {
            tenantId: context.tenantId,
            actorId: context.userId,
            action: "SETTLEMENT_ATTEMPT_CREATED",
            entityType: "SETTLEMENT",
            entityId: String(settlement.id),
            newValues: {
              status: settlement.status,
              amount,
              attemptNumber: nextAttemptNumber,
              previousAttemptId: String(previous.id),
              rootSettlementId: rootId,
              memberId: previous.memberId,
              mealSessionId: context.mealSessionId,
            },
            requestId: context.requestId,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          },
          transaction,
        );

        return { settlement, created: true };
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "A settlement already exists for this member and meal session.",
        );
      }
      throw error;
    }

    if (committed.created) {
      await this.dispatchPostCommit({
        settlementId: String(committed.settlement.id),
        tenantId: context.tenantId,
        mealSessionId: context.mealSessionId,
        payerId: committed.settlement.payerId,
        payeeId: committed.settlement.payeeId,
        actorId: context.userId,
        status: committed.settlement.status,
        title: "New Settlement Attempt",
        message: `A new settlement attempt was created for settlement chain ${committed.settlement.rootSettlementId ?? committed.settlement.id}.`,
        notificationType: Notification.SETTLEMENT_UPDATED,
        action: "created",
      });
    }

    return {
      settlement: serializeSettlement(committed.settlement),
      created: committed.created,
    };
  }

  async deleteSettlement(_id: string, _context: ISettlementContext) {
    throw new ApiError(
      409,
      "Settlement records cannot be deleted. Use the cancellation workflow for eligible pending settlements.",
    );
  }

  private async dispatchPostCommit(result: IPostCommitSettlement) {
    const payload = {
      resource: RealtimeResource.SETTLEMENT,
      action:
        result.action === "created"
          ? RealtimeAction.CREATED
          : RealtimeAction.UPDATED,
      tenantId: result.tenantId,
      mealSessionId: result.mealSessionId,
      settlementId: result.settlementId,
      status: result.status,
    };

    const recipientIds = new Set([
      result.payerId,
      result.payeeId,
      ...(result.extraRecipientIds ?? []),
    ]);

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
          "Settlement socket event failed.",
        );
      }
    }

    for (const userId of new Set([
      result.payerId,
      result.payeeId,
      ...(result.extraRecipientIds ?? []),
    ])) {
      if (userId === result.actorId) continue;

      try {
        await notificationService.create({
          tenantId: result.tenantId,
          userId,
          createdBy: result.actorId,
          mealSessionId: result.mealSessionId,
          title: result.title,
          message: result.message,
          type: result.notificationType,
        });
      } catch (error) {
        logger.error(
          {
            error,
            tenantId: result.tenantId,
            userId,
            settlementId: result.settlementId,
          },
          "Settlement notification creation failed.",
        );
      }
    }
  }
}

const SETTLEMENT_STATUSES: readonly SettlementStatus[] = [
  "PENDING",
  "PAID",
  "AWAITING_CONFIRMATION",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
  "EXPIRED",
];
const SETTLEMENT_PAYMENT_METHODS: readonly SettlementPaymentMethod[] = [
  "CASH",
  "BKASH",
  "NAGAD",
  "ROCKET",
  "BANK",
  "OTHER",
];

export const settlementService = new SettlementService();
