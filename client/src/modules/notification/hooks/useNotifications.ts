import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { notificationApi } from "../api/notification.api";
import { getPendingNotificationIds } from "../services/notificationDeleteQueue";

export const useNotifications = (params?: {
  page?: number;
  limit?: number;
}) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.notifications.list(
      { tenantId, mealSessionId },
      params,
    ),

    queryFn: async () => {
      const response = await notificationApi.getAll(params);

      if (!tenantId || !mealSessionId) {
        return response;
      }

      const pendingIds = getPendingNotificationIds({
        tenantId,
        mealSessionId,
      });

      if (pendingIds.size === 0) {
        return response;
      }

      return {
        ...response,
        data: response.data.filter(
          (notification) => !pendingIds.has(notification.id),
        ),
      };
    },

    enabled: Boolean(tenantId && mealSessionId),
  });
};
