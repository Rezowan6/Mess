import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { CurrentBillTable } from "../components/CurrentBillTable";
import { CurrentBillContentSkeleton } from "../components/skeleton/CurrentBillContentSkeleton";
import { CurrentBillHistoryPage } from "../pages/CurrentBillHistoryPage";
import { CurrentBillPage } from "../pages/CurrentBillPage";
import { DeletedCurrentBillsPage } from "../pages/DeletedCurrentBillsPage";

export const currentBillRoutes = {
  path: ROUTES.CURRENT_BILL,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="currentBill"
      fallback={<CurrentBillContentSkeleton />}
    />
  ),
  children: [
    {
      element: <RoleGuard allowedRoles={[ROLES.CURRENT_BILL_MANAGER]} />,
      children: [
        {
          element: <CurrentBillPage />,
          children: [
            {
              index: true,
              element: <CurrentBillTable />,
            },
            {
              path: "history/:userId",
              element: <CurrentBillHistoryPage />,
            },
            {
              path: "deleted",
              element: <DeletedCurrentBillsPage />,
            },
          ],
        },
      ],
    },
  ],
};
