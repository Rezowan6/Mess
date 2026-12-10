import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { MealEntryTableSkeleton } from "../components/skeleton/MealEntryTableSkeleton";
import { MealEntryPage } from "../pages/MealEntryPage";
import { MealHistoryPage } from "../pages/MealHistoryPage";
import { MembersMealSummaryPage } from "../pages/MembersMealSummaryPage";
import { TodayMealEntriesPage } from "../pages/TodayMealEntriesPage";

export const mealEntryRoutes = {
  path: ROUTES.MEAL_ENTRY,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="mealEntry"
      fallback={<MealEntryTableSkeleton />}
    />
  ),
  children: [
    {
      element: (
        <RoleGuard
          allowedRoles={[
            ROLES.ADMIN,
            ROLES.MANAGER,
            ROLES.MESS_MALIK,
          ]}
        />
      ),
      children: [
        {
          element: <MealEntryPage />,
          children: [
            {
              index: true,
              element: <MembersMealSummaryPage />,
            },
            {
              path: "history",
              element: <MealHistoryPage />,
            },
            {
              path: "today-meals",
              element: <TodayMealEntriesPage />,
            },
          ],
        },
      ],
    },
  ],
};
