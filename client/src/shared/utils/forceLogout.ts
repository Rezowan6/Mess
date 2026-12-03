import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { useDashboardSessionStore } from "@/modules/dashboard/store/dashboardSession.store";
import { queryClient } from "@/services/queryClient";

export const forceLogout = () => {
  queryClient.clear();

  useDashboardSessionStore.getState().reset();
  useTenantStore.getState().clearTenant();
  useAuthStore.getState().logout();

  window.location.replace("/");
};
