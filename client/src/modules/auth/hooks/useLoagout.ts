import { cleanupPushSubscriptionForLogout } from "@/modules/notification/hooks/usePushNotifications";
import { forceLogout } from "@/shared/utils/forceLogout";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";

export const useLogout = () => {
  return useMutation({
    mutationFn: async () => {
      const logoutRequest = authApi.logout();
      const cleanupRequest = cleanupPushSubscriptionForLogout().catch(
        () => undefined,
      );
      const [, response] = await Promise.all([cleanupRequest, logoutRequest]);

      return response;
    },

    onSettled: () => {
      forceLogout();
    },
  });
};
