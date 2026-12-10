

import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RiceTableSkeleton } from "../components/skeleton/RiceTableSkeleton";
import { RiceLayout } from "../layout/RiceLayout";
import { RiceManagementPage } from "../pages/RiceManagementPage";
import { RiceHistoryPage } from "../pages/RiceHistoryPage";

export const riceRoutes = {
  path: `${ROUTES.EXPENSE}/rice`,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="rice"
      fallback={<RiceTableSkeleton />}
    />
  ),
  children: [
    {
      element: <RiceLayout />,
      children: [
        {
          index: true,
          element: <RiceManagementPage />,
        },
        {
          path: ":riceId",
          element: <RiceHistoryPage />,
        },
      ],
    },
  ],
};
