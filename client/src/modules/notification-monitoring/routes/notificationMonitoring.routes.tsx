import { ROUTES } from "@/shared/constants/routes";
import { RoleGuard } from "@/shared/guards/role.guard";
import { ROLES } from "@/shared/constants/roles";
import { NotificationMonitoringPage } from "../pages/NotificationMonitoringPage";

export const notificationMonitoringRoutes = {
  path: ROUTES.SYSTEM_MONITORING_NOTIFICATIONS,
  element: <RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]} />,
  children: [
    {
      index: true,
      element: <NotificationMonitoringPage />,
    },
  ],
};
