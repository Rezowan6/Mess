import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { RoleGuard } from "@/shared/guards/role.guard";

import { MonitoringAlertsPage } from "../pages/MonitoringAlertsPage";
import { MonitoringJobsPage } from "../pages/MonitoringJobsPage";
import { MonitoringWorkersPage } from "../pages/MonitoringWorkersPage";
import { SystemMonitoringPage } from "../pages/SystemMonitoringPage";
import { BillingMonitoringPage } from "../pages/billing/BillingMonitoringPage";
import { BillingPaymentsPage } from "../pages/billing/BillingPaymentsPage";
import { BillingSubscriptionsPage } from "../pages/billing/BillingSubscriptionsPage";
import { BillingModuleAccessPage } from "../pages/billing/BillingModuleAccessPage";
import { BillingReconciliationJobsPage } from "../pages/billing/BillingReconciliationJobsPage";
// import { NotificationMonitoringPage } from "../../notification-monitoring/pages/NotificationMonitoringPage";

export const systemMonitoringRoutes = {
  path: ROUTES.SYSTEM_MONITORING,
  element: <RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]} />,
  children: [
    {
      index: true,
      element: <SystemMonitoringPage />,
    },
    // {
    //   path: "notifications",
    //   element: <NotificationMonitoringPage />,
    // },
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
    {
      path: "billing",
      element: <BillingMonitoringPage />,
    },
    {
      path: "billing/payments",
      element: <BillingPaymentsPage />,
    },
    {
      path: "billing/subscriptions",
      element: <BillingSubscriptionsPage />,
    },
    {
      path: "billing/module-access",
      element: <BillingModuleAccessPage />,
    },
    {
      path: "billing/jobs",
      element: <BillingReconciliationJobsPage />,
    },
  ],
};
