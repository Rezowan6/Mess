import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";

import { SettlementContentSkeleton } from "../components/skeleton/SettlementContentSkeleton";
import { SettlementPage } from "../pages/SettlementPage";
import { SettlementListPage } from "../pages/SettlementListPage";

export const settlementRoutes = {
  path: ROUTES.SETTLEMENT,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="settlement"
      fallback={<SettlementContentSkeleton />}
    />
  ),
  children: [
    {
      element: <SettlementPage />,
      children: [
        {
          index: true,
          element: <SettlementListPage />,
        },
      ],
    },
  ],
};