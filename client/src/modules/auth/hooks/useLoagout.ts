import { cleanupPushSubscriptionForLogout } from "@/modules/notification/hooks/usePushNotifications";
import { forceLogout } from "@/shared/utils/forceLogout";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";

export const useLogout = () => {
  return useMutation({
    mutationFn: async () => {
      // Server-side deregistration must run before auth logout so that
      // the previous member's association is cleared while a valid token
      // is still available. Browser subscription/permission are preserved
      // by cleanupPushSubscriptionForLogout.
      await cleanupPushSubscriptionForLogout().catch(() => undefined);

      const response = await authApi.logout();
      return response;
    },

    onSettled: () => {
      forceLogout();
    },
  });
};
