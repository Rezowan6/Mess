import { ApiError } from "@/utils/ApiError.js";
import { paymentRepository } from "../payment.repository.js";
import { subscriptionRepository } from "../subscription/subscription.repository.js";
import { SubscriptionStatus } from "../subscription/subscription.interface.js";
import { PaymentStatus } from "../payment.interface.js";
import { billingReconciliationJobRepository } from "./billingReconciliationJob.repository.js";
import {
  ReconciliationOperationType,
  ReconciliationJobStatus,
} from "./billingReconciliationJob.interface.js";
import { PaymentGatewayFactory } from "../gateways/gateway.factory.js";
import { assertPaymentAmountMatches } from "../payment.amount.util.js";
import sequelize from "@/configs/db.js";
import { Op } from "sequelize";
import { paymentGatewayEventRepository } from "../gateway-events/paymentGatewayEvent.repository.js";
import { GatewayEventStatus } from "../gateway-events/paymentGatewayEvent.interface.js";

export class BillingReconciliationService {
  async processGatewayEvent(jobId: number) {
    const job = await billingReconciliationJobRepository.findById(jobId);
    if (!job || !job.gatewayEventId)
      throw new ApiError(404, "Job or event not found");

    const event = await paymentGatewayEventRepository.findById(
      job.gatewayEventId,
    );
    if (!event) throw new ApiError(404, "Gateway event not found");

    if (event.status === GatewayEventStatus.PROCESSED) {
      await billingReconciliationJobRepository.markCompleted(
        job.id,
        "Event already processed",
      );
      return;
    }

    await paymentGatewayEventRepository.update(
      { id: event.id },
      { status: GatewayEventStatus.PROCESSING },
    );

    try {
      const payment = await paymentRepository.findById(event.paymentId);
      if (!payment) throw new ApiError(404, "Payment not found");

      if (payment.status === PaymentStatus.SUCCESS) {
        await paymentGatewayEventRepository.update(
          { id: event.id },
          { status: GatewayEventStatus.PROCESSED, processedAt: new Date() },
        );
        await billingReconciliationJobRepository.markCompleted(
          job.id,
          "Payment already successful",
        );
        return;
      }

      const gateway = PaymentGatewayFactory.getGateway(payment.gateway);
      const verifyResponse = await gateway.verifyPayment(
        event.gatewayPaymentId,
      );

      if (!verifyResponse.success) {
        await paymentGatewayEventRepository.update(
          { id: event.id },
          {
            status: GatewayEventStatus.FAILED,
            lastError: verifyResponse.message,
          },
        );
        await billingReconciliationJobRepository.markFailed(
          job.id,
          verifyResponse.message || "Verification failed",
          new Date(Date.now() + 60000),
        );
        return;
      }

      const gatewayResponse = verifyResponse.gatewayResponse as
        | { amount?: string; paymentID?: string; trxID?: string }
        | undefined;
      assertPaymentAmountMatches(payment.amount, gatewayResponse?.amount);

      await sequelize.transaction(async (transaction) => {
        const latestPayment = await paymentRepository.findByIdForUpdate(
          payment.id,
          transaction,
        );
        if (!latestPayment) throw new ApiError(404, "Payment not found");
        if (latestPayment.status === PaymentStatus.SUCCESS) return;

        await paymentRepository.update(
          {
            id: latestPayment.id,
            tenantId: latestPayment.tenantId,
            status: {
              [Op.in]: [PaymentStatus.PENDING, PaymentStatus.PROCESSING],
            },
          },
          {
            status: PaymentStatus.SUCCESS,
            transactionId: verifyResponse.transactionId ?? null,
            paidAt: verifyResponse.paidAt ?? new Date(),
            gatewayResponse: verifyResponse,
            failureReason: null,
          },
          { transaction },
        );

        await paymentGatewayEventRepository.update(
          { id: event.id },
          {
            status: GatewayEventStatus.PROCESSED,
            processedAt: new Date(),
            transaction: transaction as any,
          },
        );
      });

      await this.enqueueActivateSubscription(
        job.tenantId,
        payment.id,
        payment.subscriptionId,
        "AUTO_AFTER_GATEWAY_EVENT",
      );
      await billingReconciliationJobRepository.markCompleted(
        job.id,
        "Payment verified and activation queued",
      );
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Unknown error";
      await paymentGatewayEventRepository.update(
        { id: event.id },
        { status: GatewayEventStatus.FAILED, lastError: errMsg },
      );
      await billingReconciliationJobRepository.markFailed(
        job.id,
        errMsg,
        new Date(Date.now() + 60000 * (job.attempts + 1)),
      );
      throw error;
    }
  }

  async activateVerifiedSubscription(jobId: number) {
    const job = await billingReconciliationJobRepository.findById(jobId);
    if (!job || !job.subscriptionId)
      throw new ApiError(404, "Job or subscription not found");

    try {
      const subscription = await subscriptionRepository.findByIdWithOptions(
        job.subscriptionId,
        { lock: sequelize.LOCK.UPDATE },
      );
      if (!subscription) {
        await billingReconciliationJobRepository.markCompleted(
          job.id,
          "Subscription not found, skipping",
        );
        return;
      }

      if (subscription.status === SubscriptionStatus.ACTIVE) {
        await billingReconciliationJobRepository.markCompleted(
          job.id,
          "Subscription already active",
        );
        return;
      }

      if (subscription.status !== SubscriptionStatus.PENDING) {
        await billingReconciliationJobRepository.markFailed(
          job.id,
          `Invalid state for activation: ${subscription.status}`,
          new Date(Date.now() + 300000),
        );
        return;
      }

      await sequelize.transaction(async (transaction) => {
        if (subscription.replacesSubscriptionId) {
          await subscriptionRepository.update(
            {
              id: subscription.replacesSubscriptionId,
              tenantId: subscription.tenantId,
              status: SubscriptionStatus.ACTIVE,
            },
            { status: SubscriptionStatus.EXPIRED, endDate: new Date() },
            { transaction },
          );
        }
        await subscriptionRepository.update(
          {
            id: subscription.id,
            tenantId: subscription.tenantId,
            status: SubscriptionStatus.PENDING,
          },
          { status: SubscriptionStatus.ACTIVE },
          { transaction },
        );
      });

      await billingReconciliationJobRepository.markCompleted(
        job.id,
        "Subscription activated successfully",
      );
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Unknown error";
      await billingReconciliationJobRepository.markFailed(
        job.id,
        errMsg,
        new Date(Date.now() + 60000 * (job.attempts + 1)),
      );
      throw error;
    }
  }

  async enqueueActivateSubscription(
    tenantId: number,
    paymentId: number,
    subscriptionId: number,
    reason: string,
  ) {
    const idempotencyKey = `activate_sub_${paymentId}_${subscriptionId}`;
    const existing =
      await billingReconciliationJobRepository.findByIdempotencyKey(
        idempotencyKey,
      );
    if (existing) return existing;

    return billingReconciliationJobRepository.create({
      tenantId,
      paymentId,
      subscriptionId,
      operationType: ReconciliationOperationType.ACTIVATE_VERIFIED_SUBSCRIPTION,
      status: ReconciliationJobStatus.PENDING,
      attempts: 0,
      maxAttempts: 5,
      availableAt: new Date(),
      requestedBy: "SYSTEM",
      requestReason: reason,
      idempotencyKey,
    });
  }
}

export const billingReconciliationService = new BillingReconciliationService();
