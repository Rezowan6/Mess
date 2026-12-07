import { Navigate, Outlet } from "react-router-dom";

import { useAuthStore } from "@/modules/auth/store/auth.store";
import { PageLoader } from "@/shared/components/feedback/PageLoader";
import { ROUTES } from "@/shared/constants/routes";

export const PublicRoute = () => {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isInitialized) return <PageLoader />;

  if (isAuthenticated && !user) return <PageLoader />;

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={
          user.role === "systemOwner"
            ? ROUTES.PLANS
            : user.tenantMemberships.length > 0
              ? ROUTES.DASHBOARD
              : ROUTES.TENANT
        }
        replace
      />
    );
  }

  return <Outlet />;
};
