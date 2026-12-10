import { EggLayout } from "@/modules/egg/layouts/EggLayout";

import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { EggTableSkeleton } from "../components/skeleton/EggTableSkeleton";
import { EggHistoryPage } from "../pages/EggHistoryPage";
import { EggManagementPage } from "../pages/EggManagementPage";

export const eggRoutes = {
  path: `${ROUTES.EXPENSE}/egg`,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="egg"
      fallback={<EggTableSkeleton />}
    />
  ),
  children: [
    {
      element: <EggLayout />,
      children: [
        {
          index: true,
          element: <EggManagementPage />,
        },
        {
          path: "history/:memberId",
          element: <EggHistoryPage />,
        },
      ],
    },
  ],
};
