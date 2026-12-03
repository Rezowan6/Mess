import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { SettlementConfirmationPage } from "../pages/SettlementConfirmationPage";

export const settlementConfirmationRoutes = {
  path: ROUTES.SETTLEMENT_CONFIRMATION,
  element: (
    <ModuleSubscriptionGuard moduleKey="settlementConfirmation" />
  ),
  children: [
    {
      element: <PermissionGuard permission={PERMISSIONS.SETTLEMENT_VIEW} />,
      children: [
        {
          index: true,
          element: <SettlementConfirmationPage />,
        },
      ],
    },
  ],
};
