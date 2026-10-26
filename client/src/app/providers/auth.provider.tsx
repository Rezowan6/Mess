import { useEffect, useRef, type ReactNode } from "react";

import { useMe } from "@/modules/auth/hooks/useMe";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { reconcilePushSubscription } from "@/modules/notification/hooks/usePushNotifications";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus";
import { tokenStorage } from "@/shared/utils/token";

interface Props {
  children: ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
  const { isOffline } = useOnlineStatus();

  const token = tokenStorage.get();

  const initialized = useAuthStore((state) => state.isInitialized);
  const storedUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  const currentTenant = useTenantStore((state) => state.currentTenant);
  const setTenant = useTenantStore((state) => state.setTenant);

  const {
    data: meUser,
    isLoading,
    isError,
  } = useMe({
    enabled: !!token && !isOffline,
  });

  const lastReconcileAt = useRef(0);

  useEffect(() => {
    const reconcile = (oldEndpoint?: string | null) => {
      const now = Date.now();

      if (!oldEndpoint && now - lastReconcileAt.current < 3000) {
        return;
      }

      lastReconcileAt.current = now;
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

    reconcile();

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
  }, []);

  useEffect(() => {
    if (isLoading) return;

    if (meUser) {
      setUser(meUser);

      if (meUser.tenantMemberships?.length) {
        const membership =
          meUser.tenantMemberships.find(
            (item) => item.tenantId === currentTenant?.tenantId,
          ) ?? meUser.tenantMemberships[0];

        setTenant({
          tenantId: membership.tenantId,
          role: membership.role,
          status: membership.status,
          tenant: membership.tenant,
        });
      }

      setInitialized(true);
      return;
    }

    if (isOffline && storedUser) {
      setInitialized(true);
      return;
    }

    if (isError && storedUser) {
      setInitialized(true);
      return;
    }

    setInitialized(true);
  }, [
    isLoading,
    isError,
    isOffline,
    meUser,
    storedUser,
    currentTenant?.tenantId,
    setUser,
    setTenant,
    setInitialized,
  ]);

  if (!initialized) {
    return <PageLoader />;
  }

  return <>{children}</>;
};
