import { env } from "@/configs/env.js";

let nextPushStartAt = 0;
let queue = Promise.resolve();

export const waitForNotificationPushSlot = async (): Promise<void> => {
  const previous = queue;
  let release: () => void = () => undefined;
  queue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;

  const intervalMs = 1_000 / env.MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND;
  try {
    const waitMs = Math.max(0, nextPushStartAt - Date.now());
    if (waitMs > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
    }
    nextPushStartAt = Date.now() + intervalMs;
  } finally {
    release();
  }
};
