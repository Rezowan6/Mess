import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { PageLoader } from "../components/feedback/PageLoader";
import { ROUTES } from "../constants/routes";
import { useModuleAccess } from "@/modules/subscription/hooks/useModuleAccess";
import { ErrorState } from "../components/feedback/ErrorState";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

interface Props {
  moduleKey: string;
  children?: ReactNode;
  fallback?: ReactNode;
}

export const ModuleSubscriptionGuard = ({
  moduleKey,
  fallback,
  children,
}: Props) => {
  const location = useLocation();
  const accessQuery = useModuleAccess();
  const tenantId = useCurrentTenantId();

  if (!tenantId) {
    return (
      <ErrorState
        title="Tenant Context Required"
        description="Select an active tenant before accessing this module."
      />
    );
  }

  if (accessQuery.isPending) {
    return fallback ?? <PageLoader />;
  }

  if (accessQuery.isError || !accessQuery.data) {
    return (
      <ErrorState
        title="Unable to Check Module Access"
        description="Module entitlement could not be loaded."
        onRetry={() => void accessQuery.refetch()}
      />
    );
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
