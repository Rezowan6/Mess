import { useAuthStore } from "@/modules/auth/store/auth.store";
import type { INotification } from "@/modules/notification/types/notification.types";
import { addNotificationToCache } from "@/modules/notification/utils/notification-cache";
import { invalidateRealtimeQueries } from "@/services/realtime/realtime-invalidation";
import { invalidateNotificationQueries } from "@/modules/notification/query/notification.invalidation";
import type { IDataUpdatedPayload } from "@/services/realtime/realtime.types";
import { socket, updateSocketAuthentication } from "@/services/socket";
import { queryKeys } from "@/shared/constants/queryKeys";
import { SocketEvent } from "@/shared/constants/socket-event";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { authApi } from "@/modules/auth/api/auth.api";
import { syncAuthUser } from "@/modules/auth/utils/syncAuthUser";

type SocketNotification = INotification & {
  tenantId?: number;
  mealSessionId?: number | null;
  type: string;
};

const isSocketNotification = (value: unknown): value is SocketNotification => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<SocketNotification>;
  return (
    Number.isSafeInteger(item.id) &&
    Number(item.id) > 0 &&
    typeof item.title === "string" &&
    typeof item.message === "string" &&
    typeof item.type === "string" &&
    typeof item.isRead === "boolean" &&
    typeof item.createdAt === "string"
  );
};

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id || !tenantId || !updateSocketAuthentication(accessToken)) {
      socket.disconnect();
      return;
    }

    const handleConnect = () => {
      socket.emit(SocketEvent.JOIN, {
        tenantId,
        ...(mealSessionId ? { mealSessionId } : {}),
      });
      if (mealSessionId) {
        invalidateNotificationQueries(queryClient, { tenantId, mealSessionId });
      }
    };

    const handleDataUpdated = (payload: IDataUpdatedPayload) => {
      if (payload.tenantId !== tenantId) return;

      // Meal session events are tenant-scoped.
      // Opening a new session must update every active tenant client,
      // even if they currently selected an older session.
      if (
        payload.resource !== "meal-session" &&
        payload.mealSessionId !== undefined &&
        payload.mealSessionId !== null &&
        payload.mealSessionId !== mealSessionId
      ) {
        return;
      }

      void invalidateRealtimeQueries(queryClient, payload);
    };

    const handleNotification = (payload: unknown) => {
      if (!isSocketNotification(payload)) return;

      // ? Always synchronize role, even if another tenant is selected.
      if (payload.type === "ROLE_UPDATED") {
        void queryClient
          .fetchQuery({
            queryKey: queryKeys.auth.me,
            queryFn: authApi.getMe,
            staleTime: 0,
          })
          .then(syncAuthUser)
          .catch(() => undefined);
      }

      // ? Keep notification data isolated by tenant.
      if (payload.tenantId !== undefined && payload.tenantId !== tenantId) {
        return;
      }

      if (
        typeof payload.mealSessionId === "number" &&
        payload.mealSessionId !== mealSessionId
      ) {
        return;
      }

      if (mealSessionId) {
        addNotificationToCache(
          queryClient,
          payload as INotification,
          tenantId,
          mealSessionId,
        );
        void queryClient.invalidateQueries({
          queryKey: queryKeys.notifications.all({
            tenantId,
            mealSessionId,
          }),
        });
      }
    };

    socket.on("connect", handleConnect);
    socket.on(SocketEvent.DATA_UPDATED, handleDataUpdated);
    socket.on(SocketEvent.NOTIFICATION, handleNotification);

    socket.connect();
    if (socket.connected) handleConnect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off(SocketEvent.DATA_UPDATED, handleDataUpdated);
      socket.off(SocketEvent.NOTIFICATION, handleNotification);
      socket.disconnect();
    };
  }, [user?.id, accessToken, tenantId, mealSessionId, queryClient]);

  return <>{children}</>;
};
