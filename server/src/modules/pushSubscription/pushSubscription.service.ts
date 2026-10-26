import { createHash } from "node:crypto";
import { UniqueConstraintError } from "sequelize";

import { env } from "@/configs/env.js";
import { ApiError } from "@/utils/ApiError.js";
import { PushSubscription } from "./pushSubscription.model.js";
import type {
  SubscribePushInput,
  UnsubscribePushInput,
} from "./pushSubscription.validation.js";

const hashEndpoint = (endpoint: string): string =>
  createHash("sha256").update(endpoint, "utf8").digest("hex");

const MAX_USER_AGENT_LENGTH = 512;

class PushSubscriptionService {
  private ensureEnabled(): void {
    if (!env.PUSH_ENABLED) {
      throw new ApiError(503, "Push notifications are currently disabled.");
    }
  }

  async subscribe(
    userId: number,
    input: SubscribePushInput,
    userAgent?: string,
  ) {
    this.ensureEnabled();

    const { endpoint, expirationTime, keys } = input.subscription;
    const endpointHash = hashEndpoint(endpoint);

    const existing = await PushSubscription.findOne({
      where: { endpointHash },
    });

    if (existing) {
      // Never silently transfer a device endpoint between user accounts.
      if (existing.userId !== userId) {
        throw new ApiError(
          409,
          "This device subscription is already registered to another account.",
        );
      }

      await existing.update({
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        expirationTime:
          expirationTime === undefined || expirationTime === null
            ? null
            : new Date(expirationTime),
        userAgent: userAgent?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
      });

      return {
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: existing.updatedAt,
      };
    }

    try {
      const subscription = await PushSubscription.create({
        userId,
        endpoint,
        endpointHash,
        p256dh: keys.p256dh,
        auth: keys.auth,
        expirationTime:
          expirationTime === undefined || expirationTime === null
            ? null
            : new Date(expirationTime),
        userAgent: userAgent?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
        lastUsedAt: null,
      });

      return {
        id: subscription.id,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      };
    } catch (error) {
      // Handle concurrent registration of the same endpoint safely.
      if (error instanceof UniqueConstraintError) {
        const concurrentSubscription = await PushSubscription.findOne({
          where: { endpointHash },
        });

        if (concurrentSubscription?.userId !== userId) {
          throw new ApiError(
            409,
            "This device subscription is already registered to another account.",
          );
        }

        if (concurrentSubscription) {
          await concurrentSubscription.update({
            p256dh: keys.p256dh,
            auth: keys.auth,
            expirationTime:
              expirationTime === undefined || expirationTime === null
                ? null
                : new Date(expirationTime),
            userAgent: userAgent?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
          });

          return {
            id: concurrentSubscription.id,
            createdAt: concurrentSubscription.createdAt,
            updatedAt: concurrentSubscription.updatedAt,
          };
        }
      }

      throw error;
    }
  }

  async unsubscribe(userId: number, input: UnsubscribePushInput) {
    this.ensureEnabled();

    const endpointHash = hashEndpoint(input.endpoint);

    // Scope deletion to the authenticated user.
    await PushSubscription.destroy({
      where: {
        userId,
        endpointHash,
      },
    });
  }

  async getMySubscriptions(userId: number) {
    this.ensureEnabled();

    const subscriptions = await PushSubscription.findAll({
      where: { userId },
      attributes: [
        "id",
        "userAgent",
        "expirationTime",
        "lastUsedAt",
        "createdAt",
        "updatedAt",
      ],
      order: [["createdAt", "DESC"]],
    });

    // Never expose endpoint URLs or cryptographic keys in the device list.
    return subscriptions;
  }
  
  async removeMySubscriptionById(
    userId: number,
    subscriptionId: number,
  ): Promise<void> {
    this.ensureEnabled();

    const deletedCount = await PushSubscription.destroy({
      where: {
        id: subscriptionId,
        userId,
      },
    });

    if (deletedCount === 0) {
      throw new ApiError(404, "Device subscription not found.");
    }
  }
}

export const pushSubscriptionService = new PushSubscriptionService();
