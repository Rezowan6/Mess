import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { RoleGuard } from "@/shared/guards/role.guard";

import { MonitoringAlertsPage } from "../pages/MonitoringAlertsPage";
import { MonitoringJobsPage } from "../pages/MonitoringJobsPage";
import { MonitoringWorkersPage } from "../pages/MonitoringWorkersPage";
import { SystemMonitoringPage } from "../pages/SystemMonitoringPage";

export const systemMonitoringRoutes = {
  path: ROUTES.SYSTEM_MONITORING,
  element: <RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]} />,
  children: [
    {
      index: true,
      element: <SystemMonitoringPage />,
    },
    {
      path: "workers",
      element: <MonitoringWorkersPage />,
    },
    {
      path: "jobs",
      element: <MonitoringJobsPage />,
    },
    {
      path: "alerts",
      element: <MonitoringAlertsPage />,
    },
  ],
};
