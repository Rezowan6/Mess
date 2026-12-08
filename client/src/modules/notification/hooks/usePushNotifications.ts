import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import toast from "react-hot-toast";

import { env } from "@/shared/config/env";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { isAccessTokenExpired, tokenMemory } from "@/shared/utils/token";
import { pushSubscriptionApi } from "../api/pushSubscription.api";

export type PushState =
  | "checking"
  | "unsupported"
  | "denied"
  | "default"
  | "enabled";

type ResolvedPushState = Exclude<PushState, "checking">;

const PUSH_STATE_QUERY_KEY = ["push-notification-state"] as const;

const READ_TIMEOUT_MS = 3000;
const ENABLE_TIMEOUT_MS = 8000;

export const requiresIOSHomeScreenInstall = (): boolean => {
  if (typeof window === "undefined") return false;

  const isIOS =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return isIOS && !isStandalone;
};

const hasRequiredPushAPIs = (): boolean => {
  if (typeof window === "undefined") return false;

  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
};

const isPushSupported = (): boolean =>
  hasRequiredPushAPIs() && !requiresIOSHomeScreenInstall();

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
    return "default";
  }
};

/**
 * Best-effort logout cleanup. Never throw: logout must continue even if
 * the server is offline or the browser cannot unsubscribe.
 */
export const cleanupPushSubscriptionForLogout = async (): Promise<void> => {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return;
  }

  let subscription: PushSubscription | null;

  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    if (!registration) return;

    subscription = await registration.pushManager.getSubscription();
  } catch {
    return;
  }

  if (!subscription) return;

  const token = tokenMemory.get();

  if (token && !isAccessTokenExpired(token)) {
    try {
      await pushSubscriptionApi.unsubscribe(subscription.endpoint);
    } catch {
      // Logout must not be blocked by server deregistration failure.
      // Browser subscription and permission are intentionally preserved.
    }
  }

  // Intentionally do NOT call subscription.unsubscribe().
  // Browser push permission and PushSubscription belong to the browser/origin,
  // not to a specific member. They must survive logout so the next member
  // can reuse them without a fresh permission prompt.
};

/**
 * Reconcile the current browser subscription with the authenticated account.
 * Called on app startup, focus, visibility changes and service-worker messages.
 */
export const reconcilePushSubscription = async (
  oldEndpoint?: string | null,
): Promise<void> => {
  const token = tokenMemory.get();

  if (
    !token ||
    isAccessTokenExpired(token) ||
    !isPushSupported() ||
    Notification.permission !== "granted"
  ) {
    return;
  }

  let registration: ServiceWorkerRegistration;
  let subscription: PushSubscription | null;

  try {
    registration = await getRegistration(READ_TIMEOUT_MS);
    subscription = await registration.pushManager.getSubscription();
  } catch {
    return;
  }

  if (oldEndpoint && oldEndpoint !== subscription?.endpoint) {
    try {
      await pushSubscriptionApi.unsubscribe(oldEndpoint);
    } catch {
      // Continue trying to register the current endpoint.
    }
  }

  if (!subscription) return;

  try {
    await pushSubscriptionApi.subscribe(
      subscription.toJSON() as PushSubscriptionJSON,
    );
  } catch {
    // Recovery is retried on a later startup, focus or visibility event.
  }
};

const subscribeToPush = async (): Promise<void> => {
  const token = tokenMemory.get();
  if (!token || isAccessTokenExpired(token)) return;

  if (!isPushSupported()) {
    throw new Error(
      requiresIOSHomeScreenInstall()
        ? "On supported iPhone and iPad versions, add this app to your Home Screen before enabling push notifications."
        : "Push notifications require a supported browser and secure context.",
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

  let permission: NotificationPermission = Notification.permission;

  if (permission === "default") {
    permission = await Notification.requestPermission();

    if (permission !== "granted") {
      throw new Error(
        permission === "denied"
          ? "Notifications are blocked in browser settings."
          : "Notification permission was not granted.",
      );
    }
  }

  // permission is "granted" here — proceed to subscribe without another prompt.

  const applicationServerKey = decodeVapidKey(publicKey);
  const registration = await getRegistration(ENABLE_TIMEOUT_MS);

  const existingSubscription = await registration.pushManager.getSubscription();
  let subscription: PushSubscription;

  if (
    existingSubscription &&
    hasSameKey(existingSubscription, applicationServerKey)
  ) {
    subscription = existingSubscription;
  } else {
    if (existingSubscription) {
      await existingSubscription.unsubscribe();
    }

    subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });
  }

  const isNewSubscription = subscription !== existingSubscription;

  try {
    await pushSubscriptionApi.subscribe(
      subscription.toJSON() as PushSubscriptionJSON,
    );
  } catch (error) {
    if (isNewSubscription) {
      await subscription.unsubscribe().catch(() => false);
    }

    throw error;
  }
};

const unsubscribeFromPush = async (): Promise<void> => {
  const token = tokenMemory.get();
  if (!token || isAccessTokenExpired(token)) return;

  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported.");
  }

  const registration = await getRegistration(ENABLE_TIMEOUT_MS);
  const subscription = await registration.pushManager.getSubscription();

  if (!subscription) return;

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
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const supported = useMemo(() => isPushSupported(), []);

  const { data, refetch } = useQuery({
    queryKey: PUSH_STATE_QUERY_KEY,
    queryFn: readPushState,
    enabled: supported && isAuthenticated,
    staleTime: 0,
    refetchOnWindowFocus: true,
    networkMode: "always",
  });

  const state: PushState = !supported
    ? "unsupported"
    : isAuthenticated
      ? (data ?? "checking")
      : "default";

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
    if (isAuthenticated && !isPending) enableMutation.mutate();
  }, [isAuthenticated, isPending, enableMutation]);

  const disable = useCallback(() => {
    if (isAuthenticated && !isPending) disableMutation.mutate();
  }, [isAuthenticated, isPending, disableMutation]);

  const refreshState = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    state,
    isChecking: state === "checking",
    isSupported: state !== "unsupported",
    isSubscribed: state === "enabled",
    permission: (supported ? Notification.permission : "unsupported") as
      | NotificationPermission
      | "unsupported",
    isLoading: isPending,
    isPending,
    enable,
    disable,
    refreshState,
  };
};