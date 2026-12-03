

import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RiceLayout } from "../layout/RiceLayout";
import { RiceManagementPage } from "../pages/RiceManagementPage";
import { RiceHistoryPage } from "../pages/RiceHistoryPage";

export const riceRoutes = {
  path: `${ROUTES.EXPENSE}/rice`,
  element: <ModuleSubscriptionGuard moduleKey="rice" />,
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
