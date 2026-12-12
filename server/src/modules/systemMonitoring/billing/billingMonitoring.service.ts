import { ApiError } from "@/utils/ApiError.js";
import { paymentRepository } from "@/modules/payment/payment.repository.js";
import { subscriptionRepository } from "@/modules/subscription/subscription.repository.js";
import { subscriptionAccessService } from "@/modules/subscription/subscriptionAccess.service.js";
import { billingReconciliationJobRepository } from "@/modules/payment/reconciliation/billingReconciliationJob.repository.js";
import { billingReconciliationService } from "@/modules/payment/reconciliation/billingReconciliation.service.js";
import {
  ReconciliationOperationType,
  ReconciliationJobStatus,
} from "@/modules/payment/reconciliation/billingReconciliationJob.interface.js";
import { SubscriptionStatus } from "@/modules/subscription/subscription.interface.js";
import { PaymentStatus } from "@/modules/payment/payment.interface.js";
import { randomUUID } from "node:crypto";
import { Op, type WhereOptions } from "sequelize";
import { Payment } from "@/modules/payment/payment.model.js";
import { Subscription } from "@/modules/subscription/subscription.model.js";
import { Plan } from "@/modules/plan/plan.model.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { BillingReconciliationJob } from "@/modules/payment/reconciliation/billingReconciliationJob.model.js";
import { MonitoringAlert } from "@/modules/systemMonitoring/alerts/monitoringAlert.model.js";
import type { BillingListQuery } from "./billingMonitoring.validation.js";

export class BillingMonitoringService {
  private pagination(page: number, limit: number, count: number) {
    return {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
    };
  }

  private async tenantNames(tenantIds: number[]) {
    if (!tenantIds.length) return new Map<number, string>();
    const tenants = await Tenant.findAll({
      where: { id: { [Op.in]: [...new Set(tenantIds)] } },
      attributes: ["id", "name"],
    });
    return new Map(tenants.map((tenant) => [tenant.id, tenant.name]));
  }


  async overview() {
    const billingAlertTypes = [
      "gateway_verification_failed",
      "gateway_callback_processing_failed",
      "payment_subscription_mismatch",
      "subscription_activation_failed",
      "subscription_expiry_not_processed",
      "module_entitlement_mismatch",
      "payment_transaction_mismatch",
    ] as const;

    const [
      totalTenantsWithBilling,
      pendingPayments,
      processingPayments,
      successPayments,
      failedPayments,
      gatewayVerificationFailures,
      failedWebhookEvents,
      paymentSubscriptionMismatches,
      pendingSubscriptions,
      activationFailures,
      expiredSubscriptions,
      moduleEntitlementMismatches,
      reconciliationJobsPendingOrFailed,
    ] = await Promise.all([
      Subscription.count({ distinct: true, col: "tenantId" }),
      Payment.count({ where: { status: PaymentStatus.PENDING } }),
      Payment.count({ where: { status: PaymentStatus.PROCESSING } }),
      Payment.count({ where: { status: PaymentStatus.SUCCESS } }),
      Payment.count({ where: { status: PaymentStatus.FAILED } }),
      MonitoringAlert.count({
        where: { alertType: "gateway_verification_failed", state: { [Op.ne]: "resolved" } },
      }),
      MonitoringAlert.count({
        where: { alertType: "gateway_callback_processing_failed", state: { [Op.ne]: "resolved" } },
      }),
      MonitoringAlert.count({
        where: { alertType: "payment_subscription_mismatch", state: { [Op.ne]: "resolved" } },
      }),
      Subscription.count({ where: { status: SubscriptionStatus.PENDING } }),
      MonitoringAlert.count({
        where: { alertType: "subscription_activation_failed", state: { [Op.ne]: "resolved" } },
      }),
      Subscription.count({ where: { status: SubscriptionStatus.EXPIRED } }),
      MonitoringAlert.count({
        where: { alertType: "module_entitlement_mismatch", state: { [Op.ne]: "resolved" } },
      }),
      BillingReconciliationJob.count({
        where: {
          status: {
            [Op.in]: [
              ReconciliationJobStatus.PENDING,
              ReconciliationJobStatus.FAILED,
              ReconciliationJobStatus.RETRYING,
            ],
          },
        },
      }),
    ]);

    return {
      totalTenantsWithBilling,
      pendingPayments,
      processingPayments,
      successPayments,
      failedPayments,
      gatewayVerificationFailures,
      failedWebhookEvents,
      paymentSubscriptionMismatches,
      activationPendingOrFailed: pendingSubscriptions + activationFailures,
      expiredSubscriptions,
      moduleEntitlementMismatches,
      reconciliationJobsPendingOrFailed,
    };
  }

  async listPayments(query: BillingListQuery) {
    const { page, limit, tenantId, status, gateway, startDate, endDate, needsAttention } = query;
    const where: any = {};
    if (tenantId) where.tenantId = Number(tenantId);
    if (status) where.status = status;
    if (gateway) where.gateway = gateway;
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { [Op.gte]: new Date(startDate) } : {}),
        ...(endDate ? { [Op.lte]: new Date(endDate) } : {}),
      };
    }
    if (needsAttention !== undefined) {
      where.status = needsAttention
        ? { [Op.in]: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.FAILED] }
        : { [Op.notIn]: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.FAILED] };
    }

    const { rows, count } = await Payment.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    const names = await this.tenantNames(rows.map((row) => row.tenantId));
    return {
      data: rows.map((payment) => ({
        id: String(payment.id),
        tenantId: String(payment.tenantId),
        tenantName: names.get(payment.tenantId) ?? "Unknown tenant",
        gateway: payment.gateway,
        status: payment.status,
        amount: String(payment.amount),
        gatewayPaymentId: payment.gatewayPaymentId ?? undefined,
        transactionId: payment.transactionId ?? undefined,
        createdAt: payment.createdAt.toISOString(),
        paidAt: payment.paidAt?.toISOString(),
        needsAttention: [PaymentStatus.PENDING, PaymentStatus.PROCESSING, PaymentStatus.FAILED].includes(payment.status as any),
      })),
      meta: this.pagination(page, limit, count),
    };
  }

  async listSubscriptions(query: BillingListQuery) {
    const { page, limit, tenantId, status, startDate, endDate, needsAttention } = query;
    const where: WhereOptions = {};
    if (tenantId) where.tenantId = Number(tenantId);
    if (status) where.status = status;
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { [Op.gte]: new Date(startDate) } : {}),
        ...(endDate ? { [Op.lte]: new Date(endDate) } : {}),
      };
    }
    if (needsAttention === true) {
      where[Op.or as any] = [
        { status: { [Op.in]: [SubscriptionStatus.PENDING, SubscriptionStatus.EXPIRED] } },
        { status: SubscriptionStatus.ACTIVE, endDate: { [Op.lt]: new Date() } },
      ];
    } else if (needsAttention === false) {
      where.status = { [Op.notIn]: [SubscriptionStatus.PENDING, SubscriptionStatus.EXPIRED] };
    }

    const { rows, count } = await Subscription.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    const [names, plans, linkedPayments] = await Promise.all([
      this.tenantNames(rows.map((row) => row.tenantId)),
      Plan.findAll({
        where: { id: { [Op.in]: [...new Set(rows.map((row) => row.planId))] } },
        attributes: ["id", "name"],
      }),
      Payment.findAll({
        where: { subscriptionId: { [Op.in]: rows.map((row) => row.id) } },
        attributes: ["subscriptionId", "status"],
        order: [["createdAt", "DESC"]],
      }),
    ]);
    const planNames = new Map(plans.map((plan) => [plan.id, plan.name]));
    const paymentStatuses = new Map<number, string>();
    for (const payment of linkedPayments) {
      if (!paymentStatuses.has(payment.subscriptionId)) paymentStatuses.set(payment.subscriptionId, payment.status);
    }

    return {
      data: rows.map((subscription) => ({
        id: String(subscription.id),
        tenantId: String(subscription.tenantId),
        tenantName: names.get(subscription.tenantId) ?? "Unknown tenant",
        planName: planNames.get(subscription.planId) ?? "Unknown plan",
        amount: String(subscription.amount),
        status: subscription.status,
        startDate: subscription.startDate.toISOString(),
        endDate: subscription.endDate?.toISOString() ?? "",
        changeType: subscription.changeType,
        replacesSubscriptionId: subscription.replacesSubscriptionId ? String(subscription.replacesSubscriptionId) : undefined,
        linkedPaymentStatus: paymentStatuses.get(subscription.id),
        needsAttention: subscription.status === SubscriptionStatus.PENDING ||
          subscription.status === SubscriptionStatus.EXPIRED ||
          (subscription.status === SubscriptionStatus.ACTIVE && !!subscription.endDate && subscription.endDate < new Date()),
      })),
      meta: this.pagination(page, limit, count),
    };
  }

  async listReconciliationJobs(query: BillingListQuery) {
    const { page, limit, tenantId, status, startDate, endDate } = query;
    const where: WhereOptions = {};
    if (tenantId) where.tenantId = Number(tenantId);
    if (status) where.status = status;
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { [Op.gte]: new Date(startDate) } : {}),
        ...(endDate ? { [Op.lte]: new Date(endDate) } : {}),
      };
    }
    const { rows, count } = await BillingReconciliationJob.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    return {
      data: rows.map((job) => ({
        id: String(job.id),
        operationType: job.operationType,
        tenantId: String(job.tenantId),
        referenceId: String(job.paymentId ?? job.subscriptionId ?? job.gatewayEventId ?? job.id),
        status: job.status,
        attempts: job.attempts,
        maxAttempts: job.maxAttempts,
        nextRetryAt: job.availableAt.toISOString(),
        leaseExpiresAt: job.leaseExpiresAt?.toISOString(),
        lastError: job.lastError ?? undefined,
        requestedBy: job.requestedBy,
        requestReason: job.requestReason,
        startedAt: job.lockedAt?.toISOString(),
        retryable: (job.status === ReconciliationJobStatus.FAILED ||
          job.status === ReconciliationJobStatus.CANCELLED) &&
          job.attempts < job.maxAttempts,
      })),
      meta: this.pagination(page, limit, count),
    };
  }

  async reconcilePayment(
    paymentId: number,
    reason: string,
    actor: string,
    idempotencyKey?: string,
  ) {
    const payment = await paymentRepository.findById(paymentId);
    if (!payment) throw new ApiError(404, "Payment not found.");

    if (payment.status === PaymentStatus.SUCCESS) {
      throw new ApiError(
        409,
        "Payment is already successful. No reconciliation needed.",
      );
    }
    if (!payment.gatewayPaymentId) {
      throw new ApiError(400, "Payment has no gatewayPaymentId to query.");
    }

    const key =
      idempotencyKey || `manual_reconcile_pay_${paymentId}_${randomUUID()}`;
    const existing =
      await billingReconciliationJobRepository.findByIdempotencyKey(key);
    if (existing) return existing;

    return billingReconciliationJobRepository.create({
      tenantId: payment.tenantId,
      paymentId: payment.id,
      subscriptionId: payment.subscriptionId,
      operationType: ReconciliationOperationType.VERIFY_GATEWAY_PAYMENT,
      status: ReconciliationJobStatus.PENDING,
      attempts: 0,
      maxAttempts: 5,
      availableAt: new Date(),
      requestedBy: actor,
      requestReason: reason,
      idempotencyKey: key,
    });
  }

  async retrySubscriptionActivation(
    subscriptionId: number,
    reason: string,
    actor: string,
    idempotencyKey?: string,
  ) {
    const subscription = await subscriptionRepository.findById(subscriptionId);
    if (!subscription) throw new ApiError(404, "Subscription not found.");

    if (subscription.status === SubscriptionStatus.ACTIVE) {
      throw new ApiError(409, "Subscription is already active.");
    }
    if (subscription.status !== SubscriptionStatus.PENDING) {
      throw new ApiError(
        409,
        `Cannot retry activation from status: ${subscription.status}`,
      );
    }

    // Verify linked payment is SUCCESS
    const payment = await paymentRepository.findSuccessfulBySubscription(
      subscription.id,
    );
    if (!payment) {
      throw new ApiError(
        400,
        "No successful payment found for this subscription. Cannot force activate.",
      );
    }

    const key =
      idempotencyKey || `manual_activate_sub_${subscriptionId}_${randomUUID()}`;
    const existing =
      await billingReconciliationJobRepository.findByIdempotencyKey(key);
    if (existing) return existing;

    return billingReconciliationService.enqueueActivateSubscription(
      subscription.tenantId,
      payment.id,
      subscription.id,
      `MANUAL_RETRY_BY_${actor}: ${reason}`,
    );
  }

  async diagnoseModuleAccess(tenantId: number) {
    const snapshot =
      await subscriptionAccessService.getModuleAccessSnapshot(tenantId);
    return {
      tenantId,
      subscription: snapshot.subscription,
      modules: snapshot.modules,
      diagnosedAt: new Date(),
    };
  }

  async getReconciliationJobDetails(jobId: number) {
    const job = await billingReconciliationJobRepository.findById(jobId);
    if (!job) throw new ApiError(404, "Reconciliation job not found.");
    return job;
  }

  async retryFailedJob(jobId: number, reason: string, actor: string) {
    const job = await billingReconciliationJobRepository.findById(jobId);
    if (!job) throw new ApiError(404, "Job not found.");
    if (
      job.status !== ReconciliationJobStatus.FAILED &&
      job.status !== ReconciliationJobStatus.CANCELLED
    ) {
      throw new ApiError(409, `Cannot retry job in status: ${job.status}`);
    }
    if (job.attempts >= job.maxAttempts) {
      throw new ApiError(
        409,
        "Job has reached maximum retry attempts. Requires manual review.",
      );
    }

    await billingReconciliationJobRepository.update(
      { id: job.id },
      {
        status: ReconciliationJobStatus.PENDING,
        availableAt: new Date(),
        lastError: null,
        requestReason: `${job.requestReason} | RETRY: ${reason} by ${actor}`,
      },
    );
    return job;
  }
}

export const billingMonitoringService = new BillingMonitoringService();
