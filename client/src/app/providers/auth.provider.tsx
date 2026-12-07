import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type ReactNode } from "react";

import { authApi } from "@/modules/auth/api/auth.api";
import { reconcilePushSubscription } from "@/modules/notification/hooks/usePushNotifications";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import type { IAuthUser } from "@/modules/auth/types/auth.types";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { queryKeys } from "@/shared/constants/queryKeys";
import {
  isDefinitiveAuthFailure,
  refreshAccessToken,
} from "@/shared/lib/authRefresh";
import { subscribeAuthBroadcast } from "@/shared/lib/authSync";
import { forceLogout } from "@/shared/utils/forceLogout";
import { tokenMemory } from "@/shared/utils/token";

interface Props {
  children: ReactNode;
}

const syncTenantFromUser = (user: IAuthUser): void => {
  const tenantStore = useTenantStore.getState();
  const memberships = user.tenantMemberships ?? [];

  if (memberships.length === 0) {
    tenantStore.clearTenant();
    return;
  }

  const membership =
    memberships.find(
      (item) => item.tenantId === tenantStore.currentTenant?.tenantId,
    ) ?? memberships[0];

  if (!membership?.tenant) {
    tenantStore.clearTenant();
    return;
  }

  tenantStore.setTenant({
    tenantId: membership.tenantId,
    role: membership.role,
    status: membership.status,
    tenant: membership.tenant,
  });
};

export const AuthProvider = ({ children }: Props) => {
  const queryClient = useQueryClient();
  const initialized = useAuthStore((state) => state.isInitialized);
  const accessToken = useAuthStore((state) => state.accessToken);
  const initializationPending = useRef(true);
  const initializationInFlight = useRef(false);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      if (!initializationPending.current || initializationInFlight.current) {
        return;
      }

      if (navigator.onLine === false) {
        useAuthStore.getState().setInitialized(true);
        return;
      }

      initializationInFlight.current = true;
      useAuthStore.getState().setInitialized(false);

      try {
        await refreshAccessToken(tokenMemory.get());

        const user = await queryClient.fetchQuery({
          queryKey: queryKeys.auth.me,
          queryFn: authApi.getMe,
          staleTime: 0,
        });

        if (!active) return;

        useAuthStore.getState().setUser(user);
        syncTenantFromUser(user);
        initializationPending.current = false;
      } catch (error) {
        if (!active) return;

        if (isDefinitiveAuthFailure(error)) {
          forceLogout({ navigate: false });
          initializationPending.current = false;
        }
      } finally {
        initializationInFlight.current = false;

        if (active) {
          useAuthStore.getState().setInitialized(true);
        }
      }
    };

    const retryInitialization = () => {
      void initialize();
    };

    if (navigator.onLine === false) {
      useAuthStore.getState().setInitialized(true);
    } else {
      void initialize();
    }

    window.addEventListener("online", retryInitialization);
    window.addEventListener("focus", retryInitialization);

    return () => {
      active = false;
      window.removeEventListener("online", retryInitialization);
      window.removeEventListener("focus", retryInitialization);
    };
  }, [queryClient]);

  useEffect(
    () =>
      subscribeAuthBroadcast((message) => {
        if (message.type === "logout") {
          forceLogout({ broadcast: false });
          return;
        }

        useAuthStore.getState().setAccessToken(message.token);

        if (useAuthStore.getState().user) return;

        void queryClient
          .fetchQuery({
            queryKey: queryKeys.auth.me,
            queryFn: authApi.getMe,
            staleTime: 0,
          })
          .then((user) => {
            useAuthStore.getState().setUser(user);
            syncTenantFromUser(user);
            useAuthStore.getState().setInitialized(true);
          })
          .catch(() => undefined);
      }),
    [queryClient],
  );

  useEffect(() => {
    const reconcile = (oldEndpoint?: string | null) => {
      void reconcilePushSubscription(oldEndpoint);
    };

    const handleServiceWorkerMessage = (event: MessageEvent<unknown>) => {
      if (!event.data || typeof event.data !== "object") return;

      const message = event.data as {
        type?: unknown;
        oldEndpoint?: unknown;
      };

      if (message.type !== "PUSH_SUBSCRIPTION_CHANGED") return;

      reconcile(
        typeof message.oldEndpoint === "string" ? message.oldEndpoint : null,
      );
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        reconcile();
      }
    };

    if (accessToken) reconcile();

    window.addEventListener("focus", handleVisibilityChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    navigator.serviceWorker?.addEventListener(
      "message",
      handleServiceWorkerMessage,
    );

    return () => {
      window.removeEventListener("focus", handleVisibilityChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      navigator.serviceWorker?.removeEventListener(
        "message",
        handleServiceWorkerMessage,
      );
    };
  }, [accessToken]);

  if (!initialized) {
    return <PageLoader />;
  }

  return <>{children}</>;
};
