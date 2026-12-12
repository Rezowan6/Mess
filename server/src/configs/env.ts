import "dotenv/config";
import { z } from "zod";
import { durationToMilliseconds } from "@/utils/time.util.js";

const jwtDuration = z.string().refine((value) => {
  try {
    durationToMilliseconds(value);
    return true;
  } catch {
    return false;
  }
}, "Must be a valid positive JWT duration");

const jwtSecret = z
  .string()
  .refine(
    (value) => value === value.trim() && Buffer.byteLength(value, "utf8") >= 32,
    "Must contain at least 32 UTF-8 bytes and no surrounding whitespace",
  );

const envSchema = z
  .object({
    NODE_ENV: z.string(),
    APP_URL: z.string(),

    APP_TIMEZONE: z.literal("Asia/Dhaka"),
    PROCESS_ROLE: z.enum(["all", "api", "worker"]).default("all"),
    TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
    SOCKET_REDIS_URL: z.string().url().optional(),
    APP_LOCATION_LATITUDE: z.coerce.number().min(-90).max(90).default(23.8103),
    APP_LOCATION_LONGITUDE: z.coerce
      .number()
      .min(-180)
      .max(180)
      .default(90.4125),
    MAGHRIB_CALCULATION_METHOD: z
      .enum([
        "MuslimWorldLeague",
        "Egyptian",
        "Karachi",
        "UmmAlQura",
        "Dubai",
        "MoonsightingCommittee",
        "NorthAmerica",
        "Kuwait",
        "Qatar",
        "Singapore",
        "Turkey",
      ])
      .default("MuslimWorldLeague"),

    DB_NAME: z.string(),
    DB_USER: z.string(),
    DB_PASS: z.string(),
    DB_HOST: z.string(),
    DB_PORT: z.string(),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(5),

    DB_CA: z.string(),

    PORT: z.string(),

    ACCESS_TOKEN_SECRET: jwtSecret,
    ACCESS_TOKEN_EXPIRE: jwtDuration,

    REFRESH_TOKEN_SECRET: jwtSecret,
    REFRESH_TOKEN_EXPIRE: jwtDuration,
    REFRESH_TOKEN_ROTATION_GRACE_SECONDS: z.coerce
      .number()
      .int()
      .min(1)
      .max(60)
      .default(10),

    VERIFY_TOKEN_SECRET: jwtSecret,
    VERIFY_TOKEN_EXPIRE: jwtDuration,

    FRONTEND_URL: z.string().url(),
    COOKIE_SAMESITE: z.enum(["strict", "lax", "none"]).default("strict"),
    COOKIE_DOMAIN: z.string().trim().optional(),

    EMAIL_SECRET: z.string(),
    SMTP_HOST: z.string(),
    SMTP_PORT: z.string(),
    SMTP_EMAIL: z.string(),
    SMTP_PASS: z.string(),

    // resend diye mail send
    RESEND_API_KEY: z.string(),
    EMAIL_FROM: z.string(),

    // bKash
    BKASH_BASE_URL: z.string().default("https://tokenized.sandbox.bka.sh"),
    BKASH_USERNAME: z.string(),
    BKASH_PASSWORD: z.string(),
    BKASH_APP_KEY: z.string(),
    BKASH_APP_SECRET: z.string(),

    // cloudinary image upload
    CLOUDINARY_CLOUD_NAME: z.string(),
    CLOUDINARY_API_KEY: z.string(),
    CLOUDINARY_API_SECRET: z.string(),

    ACCOUNT_ENCRYPTION_KEY: z.string(),

    // Web Push / VAPID
    PUSH_ENABLED: z.preprocess((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean().default(false)),

    VAPID_PUBLIC_KEY: z.string().trim().min(1).optional(),
    VAPID_PRIVATE_KEY: z.string().trim().min(1).optional(),
    VAPID_SUBJECT: z.string().trim().min(1).optional(),

    MEAL_REQUEST_APPROVAL_BATCH_SIZE: z.coerce
      .number()
      .int()
      .min(1)
      .max(500)
      .default(100),
    MEAL_REQUEST_APPROVAL_WORKER_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(16)
      .default(2),
    MEAL_REQUEST_APPROVAL_LEASE_SECONDS: z.coerce
      .number()
      .int()
      .min(10)
      .max(3600)
      .default(120),
    MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10)
      .default(5),
    MEAL_REQUEST_GENERATION_BATCH_SIZE: z.coerce
      .number()
      .int()
      .min(1)
      .max(500)
      .default(100),
    MEAL_REQUEST_GENERATION_WORKER_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(16)
      .default(2),
    MEAL_REQUEST_GENERATION_LEASE_SECONDS: z.coerce
      .number()
      .int()
      .min(10)
      .max(3600)
      .default(120),
    MEAL_REQUEST_GENERATION_MAX_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10)
      .default(5),
    MEAL_NOTIFICATION_BATCH_SIZE: z.coerce
      .number()
      .int()
      .min(1)
      .max(500)
      .default(100),
    MEAL_NOTIFICATION_WORKER_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(16)
      .default(2),
    MEAL_NOTIFICATION_PUSH_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(32)
      .default(4),
    MEAL_NOTIFICATION_PUSH_DELIVERY_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(32)
      .default(8),
    MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND: z.coerce
      .number()
      .int()
      .min(1)
      .max(200)
      .default(50),
    MEAL_NOTIFICATION_MAX_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10)
      .default(5),
    MEAL_NOTIFICATION_LOCK_SECONDS: z.coerce
      .number()
      .int()
      .min(10)
      .max(3600)
      .default(120),
    MEAL_NOTIFICATION_POLL_INTERVAL_MS: z.coerce
      .number()
      .int()
      .min(1_000)
      .max(59_000)
      .default(2_000),

    // new added
    NOTIFICATION_OUTBOX_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .min(1)
      .max(3650)
      .default(90),

    MONITORING_HEARTBEAT_INTERVAL_MS: z.coerce
      .number()
      .int()
      .min(5_000)
      .max(60_000)
      .default(15_000),
    MONITORING_HEARTBEAT_STALE_MS: z.coerce
      .number()
      .int()
      .min(15_000)
      .max(300_000)
      .default(45_000),
    MONITORING_HEARTBEAT_OFFLINE_MS: z.coerce
      .number()
      .int()
      .min(30_000)
      .max(600_000)
      .default(90_000),
    MONITORING_WORKER_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .min(1)
      .max(365)
      .default(14),

    MONITORING_ALERT_SCAN_INTERVAL_MS: z.coerce
      .number()
      .int()
      .min(15_000)
      .max(300_000)
      .default(60_000),
    MONITORING_BACKLOG_PENDING_THRESHOLD: z.coerce
      .number()
      .int()
      .min(1)
      .max(100_000)
      .default(100),
    MONITORING_BACKLOG_AGE_MS: z.coerce
      .number()
      .int()
      .min(60_000)
      .max(86_400_000)
      .default(900_000),
    MONITORING_FAILURE_COUNT_THRESHOLD: z.coerce
      .number()
      .int()
      .min(1)
      .max(10_000)
      .default(5),
    MONITORING_ALERT_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .min(1)
      .max(365)
      .default(30),
  })
  .superRefine((env, ctx) => {
    const jwtSecrets = [
      env.ACCESS_TOKEN_SECRET,
      env.REFRESH_TOKEN_SECRET,
      env.VERIFY_TOKEN_SECRET,
    ];

    if (new Set(jwtSecrets).size !== jwtSecrets.length) {
      ctx.addIssue({
        code: "custom",
        path: ["ACCESS_TOKEN_SECRET"],
        message:
          "Access, refresh, and verification token secrets must be different",
      });
    }

    if (env.NODE_ENV === "production") {
      const placeholderSecret =
        /^(?:change(?:[-_ ]?me)?|your|replace|default|example|placeholder|secret|password|test|dev(?:elopment)?)(?:$|[-_ ].*)/i;

      for (const field of [
        "ACCESS_TOKEN_SECRET",
        "REFRESH_TOKEN_SECRET",
        "VERIFY_TOKEN_SECRET",
      ] as const) {
        if (placeholderSecret.test(env[field].trim())) {
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: `${field} must not use a default or placeholder value in production`,
          });
        }
      }
    }

    if (env.COOKIE_SAMESITE === "none" && env.NODE_ENV !== "production") {
      ctx.addIssue({
        code: "custom",
        path: ["COOKIE_SAMESITE"],
        message: "COOKIE_SAMESITE=none requires NODE_ENV=production",
      });
    }

    if (!env.PUSH_ENABLED) return;

    const requiredFields = [
      "VAPID_PUBLIC_KEY",
      "VAPID_PRIVATE_KEY",
      "VAPID_SUBJECT",
    ] as const;

    for (const field of requiredFields) {
      if (!env[field]) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} is required when PUSH_ENABLED=true`,
        });
      }
    }

    if (
      env.VAPID_SUBJECT &&
      !/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.VAPID_SUBJECT)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["VAPID_SUBJECT"],
        message: "VAPID_SUBJECT must be a valid mailto: address",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors);

    throw new Error("Invalid environment variables");
  }

  return parsed.data;
}

let cachedEnv: Env | null = null;

export function getEnv() {
  if (!cachedEnv) {
    cachedEnv = loadEnv();
  }

  return cachedEnv;
}

export const env = getEnv();
