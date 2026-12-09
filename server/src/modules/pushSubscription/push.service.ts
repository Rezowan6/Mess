import { Op } from "sequelize";
import type { PushSubscription as WebPushSubscription } from "web-push";

import { isWebPushEnabled, webPushClient } from "@/configs/webPush.js";
import { logger } from "@/utils/logger.js";
import { PushSubscription } from "./pushSubscription.model.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";

const BATCH_SIZE = 10;
const MAX_PAYLOAD_BYTES = 3_500;

export interface PushNotificationPayload {
  title: string;
  body: string;
  type: string;
  url?: string;
  tenantId?: number;
  mealSessionId?: number | null;
  notificationId?: number;
}

export interface PushDeliveryResult {
  disabled: boolean;
  attempted: number;
  delivered: number;
  removed: number;
  failed: number;
}

const getStatusCode = (error: unknown): number | undefined => {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return error.statusCode;
  }

  return undefined;
};

const normalizeInternalUrl = (url?: string): string | undefined => {
  if (!url) return undefined;

  // Only allow same-origin relative paths.
  if (
    !url.startsWith("/") ||
    url.startsWith("//") ||
    url.includes("\\") ||
    /[\u0000-\u001F]/.test(url)
  ) {
    return undefined;
  }

  return url;
};

const TENANT_NAME_CACHE_TTL = 5 * 60 * 1000;

const tenantNameCache = new Map<number, { name: string; expiresAt: number }>();

const getTenantName = async (
  tenantId?: number,
): Promise<string | undefined> => {
  if (tenantId === undefined) return undefined;

  const cached = tenantNameCache.get(tenantId);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.name;
  }

  const tenant = await Tenant.findByPk(tenantId, {
    attributes: ["name"],
  });

  if (!tenant?.name) return undefined;

  tenantNameCache.set(tenantId, {
    name: tenant.name,
    expiresAt: Date.now() + TENANT_NAME_CACHE_TTL,
  });

  return tenant.name;
};

class PushService {
  async sendToUser(
    userId: number,
    notification: PushNotificationPayload,
  ): Promise<PushDeliveryResult> {
    const result: PushDeliveryResult = {
      disabled: !isWebPushEnabled,
      attempted: 0,
      delivered: 0,
      removed: 0,
      failed: 0,
    };

    if (!isWebPushEnabled) return result;

    const tenantName = await getTenantName(notification.tenantId);

    const payload = {
      title: tenantName ?? notification.title,
      body: [notification.title, notification.body].filter(Boolean).join(": "),
      type: notification.type,
      data: {
        url: normalizeInternalUrl(notification.url) ?? "/",
        ...(notification.tenantId !== undefined
          ? { tenantId: notification.tenantId }
          : {}),
        ...(notification.mealSessionId !== undefined
          ? { mealSessionId: notification.mealSessionId }
          : {}),
        ...(notification.notificationId !== undefined
          ? { notificationId: notification.notificationId }
          : {}),
      },
    };

    const serializedPayload = JSON.stringify(payload);

    if (Buffer.byteLength(serializedPayload, "utf8") > MAX_PAYLOAD_BYTES) {
      logger.warn(
        { userId, type: notification.type },
        "Push notification skipped because payload exceeds size limit",
      );

      result.failed = 1;
      return result;
    }

    const subscriptions = await PushSubscription.findAll({
      where: { userId },
      attributes: ["id", "endpoint", "p256dh", "auth"],
    });

    result.attempted = subscriptions.length;

    for (let offset = 0; offset < subscriptions.length; offset += BATCH_SIZE) {
      const batch = subscriptions.slice(offset, offset + BATCH_SIZE);

      await Promise.all(
        batch.map(async (subscription) => {
          try {
            const webSubscription: WebPushSubscription = {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            };

            await webPushClient.sendNotification(
              webSubscription,
              serializedPayload,
            );

            result.delivered += 1;

            try {
              await subscription.update({ lastUsedAt: new Date() });
            } catch (error) {
              logger.warn(
                { error, subscriptionId: subscription.id },
                "Push delivered, but last-used timestamp could not be updated",
              );
            }
          } catch (error) {
            const statusCode = getStatusCode(error);

            if (statusCode === 404 || statusCode === 410) {
              try {
                await subscription.destroy();
                result.removed += 1;
              } catch (cleanupError) {
                result.failed += 1;

                logger.error(
                  {
                    error: cleanupError,
                    subscriptionId: subscription.id,
                  },
                  "Failed to remove an expired push subscription",
                );
              }

              return;
            }

            result.failed += 1;

            logger.warn(
              {
                statusCode,
                subscriptionId: subscription.id,
                type: notification.type,
              },
              "Push delivery failed",
            );
          }
        }),
      );
    }

    return result;
  }

  async cleanupExpiredSubscriptions(): Promise<number> {
    const deletedCount = await PushSubscription.destroy({
      where: {
        expirationTime: {
          [Op.ne]: null,
          [Op.lte]: new Date(),
        },
      },
    });

    return deletedCount;
  }
}

export const pushService = new PushService();
