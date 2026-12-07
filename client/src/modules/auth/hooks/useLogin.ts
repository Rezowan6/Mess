import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { authApi } from "../api/auth.api";

import { ROUTES } from "@/shared/constants/routes";
import { queryKeys } from "@/shared/constants/queryKeys";
import { broadcastAccessToken } from "@/shared/lib/authSync";
import { useAuthStore } from "../store/auth.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";

export const useLogin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,

    onSuccess: (res) => {
      if (!res.data?.accessToken || !res.data.user) {
        throw new Error("Login response data is undefined");
      }

      const { accessToken, user } = res.data;

      useAuthStore.getState().setAccessToken(accessToken);
      useAuthStore.getState().setUser(user);
      useAuthStore.getState().setInitialized(true);
      queryClient.setQueryData(queryKeys.auth.me, user);
      broadcastAccessToken(accessToken);

      const tenantStore = useTenantStore.getState();
      const memberships = user.tenantMemberships ?? [];
      const membership =
        memberships.find(
          (item) => item.tenantId === tenantStore.currentTenant?.tenantId,
        ) ?? memberships[0];

      if (membership?.tenant) {
        tenantStore.setTenant({
          tenantId: membership.tenantId,
          role: membership.role,
          status: membership.status,
          tenant: membership.tenant,
        });
      } else {
        tenantStore.clearTenant();
      }

      const isSystemOwner = user?.role === "systemOwner";
      const destination = isSystemOwner
        ? ROUTES.PLANS
        : memberships.length > 0
          ? ROUTES.DASHBOARD
          : ROUTES.TENANT;

      navigate(destination, { replace: true });
    },
  });
};
