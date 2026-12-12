import type { NextFunction, Request, Response } from "express";
import rateLimit, {
  type Options as RateLimitOptions,
} from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import type { RedisReply } from "rate-limit-redis";
import { createHash } from "node:crypto";
import { createClient } from "redis";
import { env } from "@/configs/env.js";
import { logger } from "@/utils/logger.js";
import { ApiError } from "@/utils/ApiError.js";

const redisClient = env.SOCKET_REDIS_URL
  ? createClient({ url: env.SOCKET_REDIS_URL })
  : null;

redisClient?.on("error", (error) =>
  logger.error({ error }, "Rate limiter Redis error"),
);

export const connectRateLimitStore = async (): Promise<void> => {
  if (redisClient && !redisClient.isOpen) {
    await redisClient.connect();
  }
};

export const closeRateLimitStore = async (): Promise<void> => {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
};

interface RateLimitConfig {
  id: string;
  windowMs: number;
  max: number;
  message: string;
  skipSuccessful?: boolean;
  keyGenerator?: RateLimitOptions["keyGenerator"];
  skip?: RateLimitOptions["skip"];
}

const standardHeaders = true;
const legacyHeaders = false;

function buildStore(id: string): RateLimitOptions["store"] | undefined {
  if (!redisClient) return undefined;

  return new RedisStore({
    prefix: `mess:${env.NODE_ENV}:${id}:`,
    sendCommand: (...args: string[]) =>
      redisClient.sendCommand(args) as Promise<RedisReply>,
  });
}

function createLimiter({
  id,
  windowMs,
  max,
  message,
  skipSuccessful,
  keyGenerator,
  skip,
}: RateLimitConfig) {
  const store = buildStore(id);

  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders,
    legacyHeaders,
    skipSuccessfulRequests: skipSuccessful ?? false,
    ...(keyGenerator ? { keyGenerator } : {}),
    ...(skip ? { skip } : {}),
    ...(store ? { store } : {}),
    passOnStoreError: false,
    handler: (_req: Request, _res: Response, next: NextFunction) =>
      next(new ApiError(429, message)),
  });
}

/**
 * Strict limiter for credential endpoints (login / refresh).
 * Applies per-IP; also tolerant to shared NAT by allowing a burst.
 */
export const createAuthRateLimiter = () =>
  createLimiter({
    id: "auth-ip",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: "Too many authentication attempts. Please try again later.",
  });

export const createLoginAccountRateLimiter = () =>
  createLimiter({
    id: "login-account",
    windowMs: 60 * 60 * 1000,
    max: 20,
    skipSuccessful: true,
    message:
      "Too many login attempts for this account. Please try again later.",
    skip: (req) =>
      typeof req.body?.email !== "string" || !req.body.email.trim(),
    keyGenerator: (req) => {
      const email = req.body.email.trim().toLowerCase();
      const accountKey = createHash("sha256").update(email).digest("hex");
      return `account:${accountKey}`;
    },
  });

/**
 * Slightly looser limiter for account creation and email verification,
 * where a single user may legitimately retry a few times.
 */
export const createRegisterRateLimiter = () =>
  createLimiter({
    id: "register",
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: "Too many accounts created from this IP. Please try again later.",
  });

export const createVerifyEmailRateLimiter = () =>
  createLimiter({
    id: "verify-email",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: "Too many verification attempts. Please try again later.",
  });

/**
 * Public, unauthenticated endpoints (e.g. invite acceptance) — protect
 * against token brute-forcing without hurting legitimate users.
 */
export const createPublicEndpointRateLimiter = () =>
  createLimiter({
    id: "public-endpoint",
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many requests. Please try again later.",
  });

/**
 * Global safety net for every API route.
 */
export const createGlobalApiRateLimiter = () =>
  createLimiter({
    id: "global-api",
    windowMs: 60 * 1000, // 1 minute
    max: 300,
    message: "Too many requests from this IP. Please slow down.",
  });

export const createNotificationMonitoringBatchRateLimiter = () =>
  createLimiter({
    id: "notification-monitoring-batch",
    windowMs: 60 * 1000,
    max: 10,
    message: "Too many notification recovery batches. Please try again later.",
  });

/**
 * Limiter for payment gateway webhooks and authenticated payment mutations.
 */
export const createWebhookRateLimiter = () =>
  createLimiter({
    id: "payment-webhook",
    windowMs: 60 * 1000,
    max: 60,
    message: "Too many webhook requests. Please slow down.",
  });

export const createPaymentMutationRateLimiter = () =>
  createLimiter({
    id: "payment-mutation",
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many payment requests. Please try again later.",
  });
