import { z } from "zod";

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

const decodeBase64Url = (value: string): Buffer =>
  Buffer.from(value, "base64url");

const isValidPublicKey = (value: string): boolean => {
  if (!BASE64URL_PATTERN.test(value)) return false;

  try {
    return decodeBase64Url(value).length === 65;
  } catch {
    return false;
  }
};

const isValidAuthSecret = (value: string): boolean => {
  if (!BASE64URL_PATTERN.test(value)) return false;

  try {
    return decodeBase64Url(value).length === 16;
  } catch {
    return false;
  }
};

const isAllowedPushEndpoint = (value: string): boolean => {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hash
    ) {
      return false;
    }

    const hostname = url.hostname.toLowerCase();

    // Allow known browser push-service hosts only.
    // Add a provider here only after verifying its official endpoint domain.
    return (
      hostname === "fcm.googleapis.com" ||
      hostname === "updates.push.services.mozilla.com" ||
      hostname.endsWith(".push.services.mozilla.com") ||
      hostname === "web.push.apple.com" ||
      hostname.endsWith(".notify.windows.com")
    );
  } catch {
    return false;
  }
};

export const subscribePushSchema = z
  .object({
    subscription: z
      .object({
        endpoint: z
          .string()
          .trim()
          .min(1)
          .max(4096)
          .refine(isAllowedPushEndpoint, {
            message: "Unsupported push service endpoint.",
          }),

        expirationTime: z.number().finite().positive().nullable().optional(),

        keys: z
          .object({
            p256dh: z.string().min(1).max(256).refine(isValidPublicKey, {
              message: "Invalid p256dh key.",
            }),

            auth: z.string().min(1).max(128).refine(isValidAuthSecret, {
              message: "Invalid auth secret.",
            }),
          })
          .strict(),
      })
      .strict(),
  })
  .strict();

export const unsubscribePushSchema = z
  .object({
    endpoint: z.string().trim().min(1).max(4096).refine(isAllowedPushEndpoint, {
      message: "Unsupported push service endpoint.",
    }),
  })
  .strict();

export type SubscribePushInput = z.infer<typeof subscribePushSchema>;
export type UnsubscribePushInput = z.infer<typeof unsubscribePushSchema>;
export const pushSubscriptionIdParamsSchema = z.object({
  id: z.coerce.number().int().positive().max(2_147_483_647),
});
