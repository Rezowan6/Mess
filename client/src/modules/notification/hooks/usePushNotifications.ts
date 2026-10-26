import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import { env } from "@/shared/config/env";
import { pushSubscriptionApi } from "../api/pushSubscription.api";

const decodeVapidKey = (key: string): ArrayBuffer => {
  const padding = "=".repeat((4 - (key.length % 4)) % 4);
  const base64 = (key + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);

  const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));

  return bytes.buffer;
};

const isPushSupported = (): boolean =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "Notification" in window &&
  "serviceWorker" in navigator &&
  "PushManager" in window;

export const usePushNotifications = () => {
  const [isSupported] = useState(isPushSupported);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification === "undefined" ? "default" : Notification.permission,
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const syncSubscription = useCallback(async () => {
    if (!isSupported) return;

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      setIsSubscribed(Boolean(subscription));

      if ("Notification" in window) {
        setPermission(Notification.permission);
      }
    } catch {
      setIsSubscribed(false);
    }
  }, [isSupported]);

  useEffect(() => {
    void syncSubscription();
  }, [syncSubscription]);

  const enable = useCallback(async () => {
    if (!isSupported || isLoading) return;

    // if (!env.vapidPublicKey?.trim()) {
    //   toast.error("Push notification configuration is missing.");
    //   return;
    // }

    setIsLoading(true);

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== "granted") {
        toast.error(
          result === "denied"
            ? "Enable notifications from your browser settings."
            : "Notification permission was not granted.",
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(
            env.vapidPublicKey ??
              "BEvEH0iuIJGVr0fua6lyWI4anI_yYzlxPTFoOTWHpFoTEZ8sR6gXFh2KpZhaB5wn1x6jQcDjBEAA3icGcvL6Rnc",
          ),
        });
      }

      try {
        await pushSubscriptionApi.subscribe(subscription.toJSON());
      } catch (error) {
        // Avoid leaving an unregistered browser subscription behind.
        if (subscription) {
          try {
            await subscription.unsubscribe();
          } catch {
            // Preserve the original registration error.
          }
        }

        throw error;
      }

      setIsSubscribed(true);
      toast.success("Push notifications enabled.");
    } catch {
      toast.error("Could not enable push notifications. Please try again.");
      await syncSubscription();
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, isLoading, syncSubscription]);

  const disable = useCallback(async () => {
    if (!isSupported || isLoading) return;

    setIsLoading(true);

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        setIsSubscribed(false);
        return;
      }

      // Remove the server record before unsubscribing locally.
      await pushSubscriptionApi.unsubscribe(subscription.endpoint);
      await subscription.unsubscribe();

      setIsSubscribed(false);
      toast.success("Push notifications disabled.");
    } catch {
      toast.error("Could not disable push notifications. Please try again.");
      await syncSubscription();
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, isLoading, syncSubscription]);

  return {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    enable,
    disable,
  };
};
