import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import toast from "react-hot-toast";

import { env } from "@/shared/config/env";
import { pushSubscriptionApi } from "../api/pushSubscription.api";

export type PushState =
  "checking" | "unsupported" | "denied" | "default" | "enabled";

type ResolvedPushState = Exclude<PushState, "checking">;

const PUSH_STATE_QUERY_KEY = ["push-notification-state"] as const;

// navigator.serviceWorker.ready never settles when no service worker is registered,
// so every wait for it has a time limit.
const READ_TIMEOUT_MS = 3000;
const ENABLE_TIMEOUT_MS = 8000;

const isPushSupported = (): boolean => {
  if (typeof window === "undefined") return false;

  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
};

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const getRegistration = async (
  timeoutMs: number,
): Promise<ServiceWorkerRegistration> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(
            "The notification service is not ready. Reload the page and try again.",
          ),
        ),
      timeoutMs,
    );
  });

  try {
    return await Promise.race([navigator.serviceWorker.ready, timeout]);
  } finally {
    clearTimeout(timer);
  }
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

// A subscription made with an old VAPID key can never receive pushes
const hasSameKey = (
  subscription: PushSubscription,
  key: Uint8Array,
): boolean => {
  const current = subscription.options.applicationServerKey;

  if (!current) return false;

  const bytes = new Uint8Array(current);

  return (
    bytes.length === key.length &&
    bytes.every((value, index) => value === key[index])
  );
};

const readPushState = async (): Promise<ResolvedPushState> => {
  if (!isPushSupported()) return "unsupported";

  if (Notification.permission === "denied") return "denied";

  try {
    const registration = await getRegistration(READ_TIMEOUT_MS);
    const subscription = await registration.pushManager.getSubscription();

    return subscription ? "enabled" : "default";
  } catch {
    // Subscription status could not be verified.
    return "default";
  }
};

const subscribeToPush = async (): Promise<void> => {
  if (!isPushSupported()) {
    throw new Error(
      "Push notifications require a supported browser and secure context.",
    );
  }

  const publicKey = env.vapidPublicKey?.trim() ?? "BEvEH0iuIJGVr0fua6lyWI4anI_yYzlxPTFoOTWHpFoTEZ8sR6gXFh2KpZhaB5wn1x6jQcDjBEAA3icGcvL6Rnc";

  if (!publicKey) {
    throw new Error(
      "Push notifications are not configured for this deployment.",
    );
  }

  if (Notification.permission === "denied") {
    throw new Error("Notifications are blocked in browser settings.");
  }

  // Call enable from a direct user interaction.
  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notifications are blocked in browser settings."
        : "Notification permission was not granted.",
    );
  }

  const applicationServerKey = decodeVapidKey(publicKey);
  const registration = await getRegistration(ENABLE_TIMEOUT_MS);

  let subscription = await registration.pushManager.getSubscription();

  // Replace a subscription that was made with a different key
  if (subscription && !hasSameKey(subscription, applicationServerKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }

  const isNewSubscription = !subscription;

  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: applicationServerKey as BufferSource,
  });

  try {
    await pushSubscriptionApi.subscribe(
      subscription.toJSON() as PushSubscriptionJSON,
    );
  } catch (error) {
    // Only remove a subscription that this attempt created.
    if (isNewSubscription) {
      await subscription.unsubscribe().catch(() => false);
    }

    throw error;
  }
};

const unsubscribeFromPush = async (): Promise<void> => {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported.");
  }

  const registration = await getRegistration(ENABLE_TIMEOUT_MS);
  const subscription = await registration.pushManager.getSubscription();

  if (!subscription) return;

  // Remove the server record first. If this fails, keep the browser
  // subscription so the user can retry safely.
  await pushSubscriptionApi.unsubscribe(subscription.endpoint);

  const unsubscribed = await subscription.unsubscribe();

  if (!unsubscribed) {
    throw new Error(
      "The server subscription was removed, but the browser could not unsubscribe. Please retry.",
    );
  }
};

export const usePushNotifications = () => {
  const queryClient = useQueryClient();
  const supported = useMemo(isPushSupported, []);

  const { data, refetch } = useQuery({
    queryKey: PUSH_STATE_QUERY_KEY,
    queryFn: readPushState,
    enabled: supported,
    // The permission can change in the browser settings, so check again on every focus
    staleTime: 0,
    refetchOnWindowFocus: true,
    // These are local browser APIs, they work offline too
    networkMode: "always",
  });

  const state: PushState = !supported ? "unsupported" : (data ?? "checking");

  const setPushState = (next: ResolvedPushState) =>
    queryClient.setQueryData(PUSH_STATE_QUERY_KEY, next);

  const enableMutation = useMutation({
    mutationFn: subscribeToPush,

    onSuccess: () => {
      setPushState("enabled");
      toast.success("Push notifications enabled on this device.");
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error, "Could not enable push notifications."),
      );

      void refetch();
    },
  });

  const disableMutation = useMutation({
    mutationFn: unsubscribeFromPush,

    onSuccess: () => {
      setPushState("default");
      toast.success("Push notifications disabled on this device.");
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          "Could not disable push notifications. Please try again.",
        ),
      );

      void refetch();
    },
  });

  const isPending = enableMutation.isPending || disableMutation.isPending;

  const enable = useCallback(() => {
    if (!isPending) enableMutation.mutate();
  }, [isPending, enableMutation]);

  const disable = useCallback(() => {
    if (!isPending) disableMutation.mutate();
  }, [isPending, disableMutation]);

  const refreshState = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    state,
    isChecking: state === "checking",
    isSupported: state !== "unsupported",
    isSubscribed: state === "enabled",
    permission: (supported ? Notification.permission : "unsupported") as
      NotificationPermission | "unsupported",
    isLoading: isPending,
    isPending,
    enable,
    disable,
    refreshState,
  };
};
