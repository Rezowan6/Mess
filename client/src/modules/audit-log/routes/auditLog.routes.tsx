import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";

import { AuditLogContentSkeleton } from "../components/skeleton/AuditLogContentSkeleton";
import { AuditLogPage } from "../pages/AuditLogPage";

export const auditLogRoutes = {
  path: ROUTES.AUDIT_LOG,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="auditLog"
      fallback={<AuditLogContentSkeleton />}
    />
  ),
  children: [
    {
      index: true,
      element: <AuditLogPage />,
    },
  ],
};
