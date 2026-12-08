import { ApiError } from "@/utils/ApiError.js";

import { Subscription } from "./subscription.model.js";
import { subscriptionRepository } from "./subscription.repository.js";

import { planRepository } from "../plan/plan.repository.js";

import {
  ICreateSubscriptionInput,
  SubscriptionStatusType,
} from "./subscription.interface.js";

import { getAppDate } from "@/utils/date.util.js";
import {
  SubscriptionChangeType,
  SubscriptionStatus,
} from "./subscription.interface.js";
import { assertSubscriptionStatusTransition } from "./subscriptionLifecycle.policy.js";

export class SubscriptionService {
  async create(payload: ICreateSubscriptionInput): Promise<Subscription> {
    const plan = await planRepository.findById(payload.planId);

    if (!plan) {
      throw new ApiError(404, "Plan not found.");
    }

    const existingActive = await subscriptionRepository.findActiveByTenant(
      payload.tenantId,
    );

    if (existingActive) {
      throw new ApiError(409, "Tenant already has an active subscription.");
    }

    const pendingSubscription =
      await subscriptionRepository.findPendingByTenant(payload.tenantId);

    if (pendingSubscription) {
      throw new ApiError(409, "Pending subscription already exists.");
    }

    const startDate = getAppDate();

    const endDate = getAppDate();
    endDate.setDate(endDate.getDate() + plan.durationDays);

    return subscriptionRepository.create({
      tenantId: payload.tenantId,
      planId: payload.planId,
      amount: plan.monthlyPrice,
      status: SubscriptionStatus.PENDING,
      isFreeTrial: false,
      startDate,
      endDate,
      changeType: payload.changeType ?? SubscriptionChangeType.INITIAL,
      replacesSubscriptionId: payload.replacesSubscriptionId ?? null,
    });
  }

  async getById(id: number, tenantId: number): Promise<Subscription> {
    const subscription = await subscriptionRepository.findByIdForTenant(
      id,
      tenantId,
    );

    if (!subscription) {
      throw new ApiError(404, "Subscription not found.");
    }

    return subscription;
  }

  async getTenantSubscriptions(tenantId: number): Promise<Subscription[]> {
    return subscriptionRepository.findByTenant(tenantId);
  }

  async getCurrentSubscription(tenantId: number) {
    const subscription =
      await subscriptionRepository.findCurrentSubscription(tenantId);

    if (!subscription) {
      throw new ApiError(404, "No active subscription found.");
    }

    return subscription;
  }

  async activate(
    subscriptionId: number,
    tenantId: number,
  ): Promise<Subscription> {
    const subscription = await this.getById(subscriptionId, tenantId);

    assertSubscriptionStatusTransition(
      subscription.status,
      SubscriptionStatus.ACTIVE,
    );

    await subscriptionRepository.update(
      {
        id: subscription.id,
        tenantId,
        status: SubscriptionStatus.PENDING,
      },
      {
        status: SubscriptionStatus.ACTIVE,
      },
    );

    return this.getById(subscription.id, tenantId);
  }

  async activateAsSystemOwner(subscriptionId: number): Promise<Subscription> {
    const subscription = await subscriptionRepository.findById(subscriptionId);

    if (!subscription) {
      throw new ApiError(404, "Subscription not found.");
    }

    return this.activate(subscription.id, subscription.tenantId);
  }

  async createRenewal(
    tenantId: number,
    subscriptionId: number,
  ): Promise<Subscription> {
    const currentSubscription = await this.getById(subscriptionId, tenantId);

    const renewableStatuses: SubscriptionStatusType[] = [
      SubscriptionStatus.ACTIVE,
      SubscriptionStatus.EXPIRED,
    ];

    if (!renewableStatuses.includes(currentSubscription.status)) {
      throw new ApiError(
        409,
        "Only an active or expired subscription can be renewed.",
      );
    }

    const pendingForTenant =
      await subscriptionRepository.findPendingByTenant(tenantId);

    if (pendingForTenant) {
      throw new ApiError(
        409,
        "A pending subscription or plan change already exists.",
      );
    }

    const existingPending = await subscriptionRepository.findPendingChange(
      tenantId,
      currentSubscription.id,
    );

    if (existingPending) {
      throw new ApiError(
        409,
        "A pending renewal already exists for this subscription.",
      );
    }

    const plan = await planRepository.findById(currentSubscription.planId);

    if (!plan || !plan.isActive) {
      throw new ApiError(404, "The current plan is not available.");
    }

    const now = getAppDate();

    const startDate =
      currentSubscription.status === SubscriptionStatus.EXPIRED ||
      !currentSubscription.endDate ||
      currentSubscription.endDate.getTime() < now.getTime()
        ? now
        : currentSubscription.endDate;

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.durationDays);

    return subscriptionRepository.create({
      tenantId,
      planId: plan.id,
      amount: plan.monthlyPrice,
      status: SubscriptionStatus.PENDING,
      isFreeTrial: false,
      startDate,
      endDate,
      changeType: SubscriptionChangeType.RENEWAL,
      replacesSubscriptionId: currentSubscription.id,
    });
  }

  async createPlanChange(
    tenantId: number,
    subscriptionId: number,
    targetPlanId: number,
  ): Promise<Subscription> {
    const currentSubscription = await this.getById(subscriptionId, tenantId);

    if (currentSubscription.status !== SubscriptionStatus.ACTIVE) {
      throw new ApiError(409, "Only an active subscription can change plans.");
    }

    const targetPlan = await planRepository.findById(targetPlanId);

    if (!targetPlan || !targetPlan.isActive) {
      throw new ApiError(404, "Target plan not found or inactive.");
    }

    if (targetPlan.id === currentSubscription.planId) {
      throw new ApiError(409, "The target plan is already active.");
    }

    const pendingForTenant =
      await subscriptionRepository.findPendingByTenant(tenantId);

    if (pendingForTenant) {
      throw new ApiError(
        409,
        "A pending subscription or plan change already exists.",
      );
    }

    const existingPending = await subscriptionRepository.findPendingChange(
      tenantId,
      currentSubscription.id,
    );

    if (existingPending) {
      throw new ApiError(409, "A pending plan change already exists.");
    }

    const changeType =
      targetPlan.monthlyPrice > currentSubscription.amount
        ? SubscriptionChangeType.UPGRADE
        : SubscriptionChangeType.DOWNGRADE;

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + targetPlan.durationDays);

    return subscriptionRepository.create({
      tenantId,
      planId: targetPlan.id,
      amount: targetPlan.monthlyPrice,
      status: SubscriptionStatus.PENDING,
      isFreeTrial: false,
      startDate,
      endDate,
      changeType,
      replacesSubscriptionId: currentSubscription.id,
    });
  }

  async expire(
    subscriptionId: number,
    tenantId: number,
  ): Promise<Subscription> {
    const subscription = await this.getById(subscriptionId, tenantId);

    assertSubscriptionStatusTransition(
      subscription.status,
      SubscriptionStatus.EXPIRED,
    );

    await subscriptionRepository.markExpired(subscription.id, tenantId);

    return this.getById(subscription.id, tenantId);
  }

  async cancel(
    subscriptionId: number,
    tenantId: number,
    reason?: string | null,
  ): Promise<Subscription> {
    const subscription = await this.getById(subscriptionId, tenantId);

    assertSubscriptionStatusTransition(
      subscription.status,
      SubscriptionStatus.CANCELLED,
    );

    await subscriptionRepository.update(
      {
        id: subscription.id,
        tenantId,
        status: subscription.status,
      },
      {
        status: SubscriptionStatus.CANCELLED,
        cancelledAt: new Date(),
        cancelReason: reason ?? null,
      },
    );

    return this.getById(subscription.id, tenantId);
  }
}
