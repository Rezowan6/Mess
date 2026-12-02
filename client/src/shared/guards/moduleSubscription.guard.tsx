import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { PageLoader } from "../components/feedback/PageLoader";
import { ROUTES } from "../constants/routes";
import { useModuleAccess } from "@/modules/subscription/hooks/useModuleAccess";

interface Props {
  moduleKey: string;
  children?: ReactNode;
}

export const ModuleSubscriptionGuard = ({ moduleKey, children }: Props) => {
  const location = useLocation();
  const accessQuery = useModuleAccess();

  if (accessQuery.isPending) {
    return <PageLoader />;
  }

  if (accessQuery.isError || !accessQuery.data) {
    return <PageLoader />;
  }

  const moduleAccess = accessQuery.data.data.modules.find(
    (item) => item.moduleKey === moduleKey,
  );

  if (!moduleAccess || !moduleAccess.hasAccess) {
    return (
      <Navigate
        to={`${ROUTES.SUBSCRIPTION}/upgrade`}
        replace
        state={{
          from: location.pathname,
          moduleKey,
        }}
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
};
