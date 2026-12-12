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

export class BillingMonitoringService {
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
