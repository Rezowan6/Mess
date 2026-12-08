import { env } from "@/configs/env.js";
import { createClient } from "redis";
import { logger } from "@/utils/logger.js";

let nextPushStartAt = 0;
let queue = Promise.resolve();
let redisClient: ReturnType<typeof createClient> | null = null;
let redisConnectPromise: Promise<void> | null = null;

const getRedisClient = async (): Promise<ReturnType<
  typeof createClient
> | null> => {
  if (!env.SOCKET_REDIS_URL) return null;

  if (!redisClient) {
    const client = createClient({ url: env.SOCKET_REDIS_URL });
    client.on("error", (error) =>
      logger.error({ error }, "Notification push rate limiter Redis error"),
    );
    redisClient = client;
    redisConnectPromise = client
      .connect()
      .then(() => undefined)
      .catch((error: unknown) => {
        redisClient = null;
        redisConnectPromise = null;
        throw error;
      });
  }

  if (redisConnectPromise) await redisConnectPromise;
  return redisClient;
};

const sleep = async (ms: number): Promise<void> => {
  if (ms > 0) {
    await new Promise<void>((resolve) => setTimeout(resolve, ms));
  }
};

const reserveDistributedPushSlot = async (
  intervalMs: number,
): Promise<void> => {
  const client = await getRedisClient();
  if (!client) return;

  const waitMs = await client.eval(
    `
      local redisTime = redis.call('TIME')
      local now = tonumber(redisTime[1]) * 1000 + math.floor(tonumber(redisTime[2]) / 1000)
      local interval = tonumber(ARGV[1])
      local nextStart = tonumber(redis.call('GET', KEYS[1])) or now
      local slot = math.max(now, nextStart)
      redis.call(
        'SET',
        KEYS[1],
        slot + interval,
        'PX',
        math.max(interval * 2, 60000, slot + interval - now + 1000)
      )
      return slot - now
    `,
    {
      keys: [`mess:${env.NODE_ENV}:notification-push-next-slot`],
      arguments: [String(Math.max(1, Math.ceil(intervalMs)))],
    },
  );
  await sleep(Number(waitMs));
};

export const waitForNotificationPushSlot = async (): Promise<void> => {
  const intervalMs = 1_000 / env.MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND;
  if (env.SOCKET_REDIS_URL) {
    await reserveDistributedPushSlot(intervalMs);
    return;
  }

  const previous = queue;
  let release: () => void = () => undefined;
  queue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;

  try {
    const waitMs = Math.max(0, nextPushStartAt - Date.now());
    await sleep(waitMs);
    nextPushStartAt = Date.now() + intervalMs;
  } finally {
    release();
  }
};

export const closeNotificationPushRateLimiter = async (): Promise<void> => {
  const client = redisClient;
  redisClient = null;
  redisConnectPromise = null;

  if (client?.isOpen) {
    await client.quit();
  }
};
