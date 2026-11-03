import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { SettlementConfirmationPage } from "../pages/SettlementConfirmationPage";
import { SettlementConfirmationHistoryPage } from "../pages/SettlementConfirmationHistoryPage";

export const settlementConfirmationRoutes = {
  path: ROUTES.SETTLEMENT_CONFIRMATION,
  element: <PermissionGuard permission={PERMISSIONS.SETTLEMENT_VIEW} />,
  children: [
    {
      index: true,
      element: <SettlementConfirmationPage />,
    },

    {
      path: "history/:settlementId",
      element: <SettlementConfirmationHistoryPage />,
    },
  ],
};
