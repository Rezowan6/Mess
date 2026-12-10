import { Navigate, Outlet } from "react-router-dom";

import type { Role } from "../constants/roles";
import { ROUTES } from "../constants/routes";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useRBAC } from "../hooks/useRBAC";
import { PageLoader } from "../components/feedback/PageLoader";

interface Props {
  allowedRoles: Role[];
}

export const RoleGuard = ({ allowedRoles }: Props) => {
  const { isOffline } = useOnlineStatus();
  const { role } = useRBAC();

  if (!role) {
    if (isOffline) {
      return <PageLoader />;
    }

    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
};
