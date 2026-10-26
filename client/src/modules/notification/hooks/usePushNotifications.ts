import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import { env } from "@/shared/config/env";
import { pushSubscriptionApi } from "../api/pushSubscription.api";

type PushState = "unsupported" | "disabled" | "denied" | "enabled" | "default";

const getPushState = (): PushState => {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }

  if (Notification.permission === "denied") return "denied";
  return "default";
};

const decodeVapidKey = (base64Key: string): Uint8Array => {
  const padding = "=".repeat((4 - (base64Key.length % 4)) % 4);
  const base64 = (base64Key + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }

  return bytes;
};

export const usePushNotifications = () => {
  const [state, setState] = useState<PushState>(getPushState);

  const refreshState = useCallback(async () => {
    const nextState = getPushState();

    if (nextState === "unsupported" || nextState === "denied") {
      setState(nextState);
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      setState(subscription ? "enabled" : "default");
    } catch {
      setState("default");
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const enableMutation = useMutation({
    mutationFn: async () => {
      if (!env.vapidPublicKey?.trim()) {
        throw new Error("Push notifications are not configured for this deployment.");
      }

      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("This browser does not support push notifications.");
      }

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
          applicationServerKey: decodeVapidKey(env.vapidPublicKey) as BufferSource,
        }));

      try {
        await pushSubscriptionApi.subscribe(subscription.toJSON() as PushSubscriptionJSON);
      } catch (error) {
        // Avoid leaving an unregistered browser subscription behind.
        if (!existing) await subscription.unsubscribe().catch(() => undefined);
        throw error;
      }
    },
    onSuccess: () => {
      setState("enabled");
      toast.success("Push notifications enabled on this device.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not enable push notifications.");
      void refreshState();
    },
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) return;

      await pushSubscriptionApi.unsubscribe(subscription.endpoint);
      await subscription.unsubscribe();
    },
    onSuccess: () => {
      setState("default");
      toast.success("Push notifications disabled on this device.");
    },
    onError: () => {
      toast.error("Could not disable push notifications. Please try again.");
    },
  });

  return {
    state,
    isPending: enableMutation.isPending || disableMutation.isPending,
    enable: enableMutation.mutate,
    disable: disableMutation.mutate,
    refreshState,
  };
};
