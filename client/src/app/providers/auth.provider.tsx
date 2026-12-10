import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { authApi } from "@/modules/auth/api/auth.api";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import type { IAuthUser } from "@/modules/auth/types/auth.types";
import { reconcilePushSubscription } from "@/modules/notification/hooks/usePushNotifications";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { queryKeys } from "@/shared/constants/queryKeys";
import {
  isDefinitiveAuthFailure,
  refreshAccessToken,
} from "@/shared/lib/authRefresh";
import { subscribeAuthBroadcast } from "@/shared/lib/authSync";
import { forceLogout } from "@/shared/utils/forceLogout";
import { tokenMemory } from "@/shared/utils/token";
import { InitPageLoader } from "@/shared/components/feedback/InitPageLoader";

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

  const [bootstrapError, setBootstrapError] = useState(false);

  // true once the first session restore has finished (success or real logout)
  const bootstrapDone = useRef(false);
  const bootstrapInFlight = useRef(false);

  const initialize = useCallback(async () => {
    if (bootstrapDone.current || bootstrapInFlight.current) return;

    // Stay on the loader while offline. OfflineMessage covers the screen,
    // and the "online" event will call this function again.
    if (navigator.onLine === false) return;

    bootstrapInFlight.current = true;

    try {
      await refreshAccessToken(tokenMemory.get());

      const user = await queryClient.fetchQuery({
        queryKey: queryKeys.auth.me,
        queryFn: authApi.getMe,
        staleTime: 0,
      });

      useAuthStore.getState().setUser(user);
      syncTenantFromUser(user);
      bootstrapDone.current = true;
      setBootstrapError(false);
      useAuthStore.getState().setInitialized(true);
    } catch (error) {
      if (isDefinitiveAuthFailure(error)) {
        // No valid session. Do not broadcast: other tabs decide on their own.
        forceLogout({ navigate: false, broadcast: false });
        bootstrapDone.current = true;
        useAuthStore.getState().setInitialized(true);
      } else {
        // Temporary problem (network, 5xx, timeout). Do NOT treat as logout.
        setBootstrapError(true);
      }
    } finally {
      bootstrapInFlight.current = false;
    }
  }, [queryClient]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void initialize();

    const retry = () => void initialize();

    window.addEventListener("online", retry);
    window.addEventListener("focus", retry);

    return () => {
      window.removeEventListener("online", retry);
      window.removeEventListener("focus", retry);
    };
  }, [initialize]);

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
            bootstrapDone.current = true;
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

  // Full-screen loader only until the very first session restore completes.
  if (!initialized) {
    if (bootstrapError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-theme-background px-4">
          <ErrorState
            title="Connection problem"
            description="We could not restore your session. Please check your connection and try again."
            onRetry={() => {
              setBootstrapError(false);
              void initialize();
            }}
          />
        </div>
      );
    }

    return <InitPageLoader />;
  }

  return <>{children}</>;
};
