import { DashboardPage } from "@/modules/dashboard/pages/DashboardPage";
import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { DashboardContentSkeleton } from "../components/skeleton/DashboardContentSkeleton";

export const dashboardModuleRoutes = {
  path: ROUTES.DASHBOARD,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="dashboard"
      fallback={<DashboardContentSkeleton />}
    />
  ),
  children: [
    {
      element: (
        <RoleGuard
          allowedRoles={[
            ROLES.MANAGER,
            ROLES.ADMIN,
            ROLES.MEMBER,
            ROLES.SYSTEM_OWNER,
            ROLES.MESS_MALIK,
            ROLES.CURRENT_BILL_MANAGER,
            ROLES.KHALA_BILL_MANAGER,
          ]}
        />
      ),
      children: [
        {
          index: true,
          element: <DashboardPage />,
        },
      ],
    },
  ],
};
