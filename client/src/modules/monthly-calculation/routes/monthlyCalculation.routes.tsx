import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { MonthlyCalculationSkeleton } from "../components/MonthlyCalculationSkeleton";
import { MonthlyCalculationPage } from "../pages/MonthlyCalculationPage";

export const monthlyCalculationRoutes = {
  path: ROUTES.MONTHLY_CALCULATION,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="monthlyCalculation"
      fallback={<MonthlyCalculationSkeleton />}
    />
  ),
  children: [
    {
      element: <RoleGuard allowedRoles={[ROLES.MANAGER]} />,
      children: [
        {
          index: true,
          element: <MonthlyCalculationPage />,
        },
      ],
    },
  ],
};
