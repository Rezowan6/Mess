import { ROUTES } from "@/shared/constants/routes";

import { AuditLogPage } from "../pages/AuditLogPage";

export const auditLogRoutes = {
  path: ROUTES.AUDIT_LOG,
  element: <AuditLogPage />,
};
