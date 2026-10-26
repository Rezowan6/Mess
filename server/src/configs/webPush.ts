import webPush from "web-push";
import { env } from "./env.js";

if (env.PUSH_ENABLED) {
  webPush.setVapidDetails(
    env.VAPID_SUBJECT!,
    env.VAPID_PUBLIC_KEY!,
    env.VAPID_PRIVATE_KEY!,
  );
}

export const webPushClient = webPush;

export const isWebPushEnabled = env.PUSH_ENABLED;

export const vapidPublicKey = env.PUSH_ENABLED ? env.VAPID_PUBLIC_KEY! : null;
