import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { useDashboardSessionStore } from "@/modules/dashboard/store/dashboardSession.store";
import { queryClient } from "@/services/queryClient";
import {
  AUTH_NAVIGATE_LOGIN_EVENT,
  broadcastLogout,
} from "@/shared/lib/authSync";

interface ForceLogoutOptions {
  broadcast?: boolean;
  navigate?: boolean;
}

export const forceLogout = ({
  broadcast = true,
  navigate = true,
}: ForceLogoutOptions = {}) => {
  if (broadcast) broadcastLogout();

  queryClient.clear();

  useDashboardSessionStore.getState().reset();
  useTenantStore.getState().clearTenant();
  useAuthStore.getState().logout();

  if (navigate && typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_NAVIGATE_LOGIN_EVENT));
  }
};
