import { cleanupPushSubscriptionForLogout } from "@/modules/notification/hooks/usePushNotifications";
import { forceLogout } from "@/shared/utils/forceLogout";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";

export const useLogout = () => {
  return useMutation({
    mutationFn: async () => {
      await cleanupPushSubscriptionForLogout();
      return authApi.logout();
    },

    onSettled: () => {
      forceLogout();
    },
  });
};
