import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { RoleGuard } from "@/shared/guards/role.guard";

import { MealPlanningTableSkeleton } from "../components/MealPlanningTableSkeleton";
import { MealPlanningLayout } from "../layouts/MealPlanningLayout";
import { MealPlanningPage } from "../pages/MealPlanningPage";

import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";

export const mealPlanningRoutes = {
  path: ROUTES.MEAL_PLANNING,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="mealPlanning"
      fallback={<MealPlanningTableSkeleton />}
    />
  ),

  children: [
    {
      element: <RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]} />,

      children: [
        {
          element: <MealPlanningLayout />,
          children: [
            {
              index: true,
              element: <MealPlanningPage />,
            },
          ],
        },
      ],
    },
  ],
};
