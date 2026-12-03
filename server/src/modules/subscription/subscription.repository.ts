import { BaseRepository } from "@/common/repo/base.repository.js";

import { Subscription } from "./subscription.model.js";

import {
  SubscriptionStatus,
  SubscriptionStatusType,
} from "./subscription.interface.js";

import { Op, Transaction } from "sequelize";
import { Plan } from "../plan/plan.model.js";

class SubscriptionRepository extends BaseRepository<Subscription> {
  constructor() {
    super(Subscription);
  }

  async findByIdForTenant(
    id: number,
    tenantId: number,
  ): Promise<Subscription | null> {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
      },
      include: [
        {
          association: "plan",
        },
      ],
    });
  }

  async findActiveByTenant(tenantId: number): Promise<Subscription | null> {
    return this.findOne({
      tenantId,
      status: SubscriptionStatus.ACTIVE,
      endDate: {
        [Op.gte]: new Date(),
      },
    });
  }

  async findActiveSubscriptionId(
    id: number,
    tenantId: number,
  ): Promise<Subscription | null> {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
        status: SubscriptionStatus.ACTIVE,
      },
      include: [
        {
          model: Plan,
          association: "plan",
        },
      ],
    });
  }

  async findPendingByTenant(tenantId: number): Promise<Subscription | null> {
    return this.findOne({
      tenantId,
      status: SubscriptionStatus.PENDING,
    });
  }

  async findByTenant(tenantId: number): Promise<Subscription[]> {
    return this.findAll({
      where: {
        tenantId,
      },
      include: [
        {
          association: "plan",
          attributes: ["name", "id"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  async findPendingChange(
    tenantId: number,
    replacesSubscriptionId: number,
  ): Promise<Subscription | null> {
    return this.findOne({
      tenantId,
      replacesSubscriptionId,
      status: SubscriptionStatus.PENDING,
    });
  }

  async findActiveSubscriptions(): Promise<Subscription[]> {
    return this.findAll({
      where: {
        status: SubscriptionStatus.ACTIVE,
      },
      order: [["createdAt", "DESC"]],
    });
  }

  async hasUsedFreeTrial(tenantId: number): Promise<boolean> {
    return this.exists({
      tenantId,
      isFreeTrial: true,
    });
  }

  async findByTenantAndPlan(
    tenantId: number,
    planId: number,
  ): Promise<Subscription | null> {
    return this.findOne({
      tenantId,
      planId,
    });
  }
  async findExpiredSubscriptions(date: Date): Promise<Subscription[]> {
    return this.findAll({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: {
          [Op.lt]: date,
        },
      },
    });
  }

  async updateStatus(
    id: number,
    tenantId: number,
    status: SubscriptionStatusType,
  ): Promise<[number]> {
    return this.update(
      {
        id,
        tenantId,
      },
      {
        status,
      },
    );
  }

  async findCurrentSubscription(
    tenantId: number,
  ): Promise<Subscription | null> {
    return this.findOneWithOptions({
      where: {
        tenantId,
        status: SubscriptionStatus.ACTIVE,
        startDate: {
          [Op.lte]: new Date(),
        },
        endDate: {
          [Op.gte]: new Date(),
        },
      },

      include: [
        {
          association: "plan",
        },
      ],
      order: [["startDate", "DESC"]],
    });
  }

  async markExpired(
    id: number,
    tenantId: number,
    transaction?: Transaction,
  ): Promise<[number]> {
    return this.update(
      {
        id,
        tenantId,
        status: SubscriptionStatus.ACTIVE,
      },
      {
        status: SubscriptionStatus.EXPIRED,
      },
      transaction ? { transaction } : undefined,
    );
  }

  async cancelSubscription(id: number, tenantId: number): Promise<[number]> {
    return this.update(
      {
        id,
        tenantId,
      },
      {
        status: SubscriptionStatus.CANCELLED,
      },
    );
  }
}

export const subscriptionRepository = new SubscriptionRepository();
