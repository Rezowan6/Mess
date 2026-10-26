import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import { env } from "@/shared/config/env";
import { pushSubscriptionApi } from "../api/pushSubscription.api";

type PushState = "unsupported" | "denied" | "enabled" | "default";
type PushPermission = NotificationPermission | "unsupported";

const isPushSupported = (): boolean => {
  if (typeof window === "undefined") return false;

  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
};

const getInitialPushState = (): PushState => {
  if (!isPushSupported()) return "unsupported";

  return Notification.permission === "denied" ? "denied" : "default";
};

const getPermission = (): PushPermission => {
  if (!isPushSupported()) return "unsupported";

  return Notification.permission;
};

const decodeVapidKey = (base64Key: string): Uint8Array => {
  const normalizedKey = base64Key.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalizedKey.length % 4)) % 4);
  const raw = window.atob(normalizedKey + padding);
  const bytes = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }

  return bytes;
};

export const usePushNotifications = () => {
  const [state, setState] = useState<PushState>(getInitialPushState);

  const refreshState = useCallback(async () => {
    if (!isPushSupported()) {
      setState("unsupported");
      return;
    }

    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      setState(subscription ? "enabled" : "default");
    } catch {
      // Subscription status could not be verified.
      // Avoid a narrowed Notification.permission comparison here.
      setState("default");
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const enableMutation = useMutation({
    mutationFn: async () => {
      if (!isPushSupported()) {
        throw new Error(
          "Push notifications require a supported browser and secure context.",
        );
      }

      const publicKey = env.vapidPublicKey?.trim();

      if (!publicKey) {
        throw new Error(
          "Push notifications are not configured for this deployment.",
        );
      }

      if (Notification.permission === "denied") {
        setState("denied");
        throw new Error("Notifications are blocked in browser settings.");
      }

      // This mutation should be triggered directly by a user interaction.
      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        if (permission === "denied") setState("denied");

        throw new Error(
          permission === "denied"
            ? "Notifications are blocked in browser settings."
            : "Notification permission was not granted.",
        );
      }

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
        }));

      try {
        await pushSubscriptionApi.subscribe(
          subscription.toJSON() as PushSubscriptionJSON,
        );
      } catch (error) {
        // Only remove subscriptions created by this attempt.
        if (!existing) {
          await subscription.unsubscribe().catch(() => false);
        }

        throw error;
      }
    },

    onSuccess: () => {
      setState("enabled");
      toast.success("Push notifications enabled on this device.");
    },

    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not enable push notifications.",
      );
      void refreshState();
    },
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      if (!isPushSupported()) {
        throw new Error("Push notifications are not supported.");
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (!subscription) return;

      // Keep the browser subscription if the server request fails,
      // so the user can retry without silently losing server consistency.
      await pushSubscriptionApi.unsubscribe(subscription.endpoint);

      const unsubscribed = await subscription.unsubscribe();

      if (!unsubscribed) {
        throw new Error(
          "The server subscription was removed, but the browser could not unsubscribe. Please retry.",
        );
      }
    },

    onSuccess: () => {
      setState("default");
      toast.success("Push notifications disabled on this device.");
    },

    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not disable push notifications. Please try again.",
      );
      void refreshState();
    },
  });

  const isPending = enableMutation.isPending || disableMutation.isPending;

  return {
    state,
    isSupported: state !== "unsupported",
    permission: getPermission(),
    isSubscribed: state === "enabled",
    isLoading: isPending,
    isPending,
    enable: () => enableMutation.mutate(),
    disable: () => disableMutation.mutate(),
    refreshState,
  };
};
