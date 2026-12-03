import { Navigate, Outlet } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { tokenStorage } from "@/shared/utils/token";
import { useAuthStore } from "@/modules/auth/store/auth.store";

export const PublicRoute = () => {
  const token = tokenStorage.get();
  const user = useAuthStore((state) => state.user);

  if (token) {
    return (
      <Navigate
        to={user?.role === "systemOwner" ? ROUTES.PLANS : ROUTES.DASHBOARD}
        replace
      />
    );
  }

  return <Outlet />;
};
