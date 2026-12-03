import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";

import { AuditLogPage } from "../pages/AuditLogPage";

export const auditLogRoutes = {
  path: ROUTES.AUDIT_LOG,
  element: <ModuleSubscriptionGuard moduleKey="auditLog" />,
  children: [
    {
      index: true,
      element: <AuditLogPage />,
    },
  ],
};
