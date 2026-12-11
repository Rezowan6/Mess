import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { RoleGuard } from "@/shared/guards/role.guard";

import { SystemMonitoringPage } from "../pages/SystemMonitoringPage";

export const systemMonitoringRoutes = {
  path: ROUTES.SYSTEM_MONITORING,
  element: <RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]} />,
  children: [
    {
      index: true,
      element: <SystemMonitoringPage />,
    },
  ],
};
