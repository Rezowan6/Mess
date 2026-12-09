import type { NextFunction, Request, Response } from "express";
import rateLimit, { type Options as RateLimitOptions } from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import type { Redis } from "ioredis";
import { ApiError } from "@/utils/ApiError.js";
import { getClientIp } from "@/utils/getClient.ip.js";

/**
 * Shared key generator: uses the client IP behind a proxy.
 * `trust proxy` must be enabled on the app for x-forwarded-for to be reliable.
 */
const ipKeyGenerator = (req: Request): string => {
  const ip = getClientIp(req) ?? "unknown";
  return ip === "::1" || ip === "127.0.0.1" ? "127.0.0.1" : ip;
};

interface RateLimitConfig {
  windowMs: number;
  max: number;
  message: string;
  skipSuccessful?: boolean;
  redis?: Redis | null;
}

const standardHeaders = true;
const legacyHeaders = false;

function buildStore(redis?: Redis | null): RateLimitOptions["store"] {
  if (!redis) return undefined;

  return new RedisStore({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sendCommand: (...args: string[]) => (redis as any).sendCommand(args),
  });
}

function createLimiter({
  windowMs,
  max,
  message,
  skipSuccessful,
  redis,
}: RateLimitConfig) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders,
    legacyHeaders,
    skipSuccessfulRequests: skipSuccessful ?? false,
    keyGenerator: ipKeyGenerator,
    store: buildStore(redis),
    handler: (_req: Request, _res: Response, next: NextFunction) =>
      next(
        new ApiError(
          429,
          message,
        ),
      ),
  });
}

/**
 * Strict limiter for credential endpoints (login / refresh).
 * Applies per-IP; also tolerant to shared NAT by allowing a burst.
 */
export const createAuthRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: "Too many authentication attempts. Please try again later.",
    redis,
  });

/**
 * Slightly looser limiter for account creation and email verification,
 * where a single user may legitimately retry a few times.
 */
export const createRegisterRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: "Too many accounts created from this IP. Please try again later.",
    redis,
  });

export const createVerifyEmailRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: "Too many verification attempts. Please try again later.",
    redis,
  });

/**
 * Public, unauthenticated endpoints (e.g. invite acceptance) — protect
 * against token brute-forcing without hurting legitimate users.
 */
export const createPublicEndpointRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many requests. Please try again later.",
    redis,
  });

/**
 * Global safety net for every API route.
 */
export const createGlobalApiRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 300,
    message: "Too many requests from this IP. Please slow down.",
    redis,
  });

/**
 * Stricter limiter for payment gateway webhooks (they can be replayed
 * cheaply by attackers if not bounded).
 */
export const createWebhookRateLimiter = (redis?: Redis | null) =>
  createLimiter({
    windowMs: 60 * 1000,
    max: 60,
    message: "Too many webhook requests. Please slow down.",
    redis,
  });
