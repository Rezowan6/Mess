import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";

import { MyProfilePageSkeleton } from "../components/skeleton/MyProfilePageSkeleton";
import { MyDepositHistoryPage } from "../pages/MyDepositHistoryPage";
import { MyEggHistoryPage } from "../pages/MyEggHistoryPage";
import { MyMealHistoryPage } from "../pages/MyMealHistoryPage";
import { MyProfileOverviewPage } from "../pages/MyProfileOverviewPage";
import { MyProfilePage } from "../pages/MyProfilePage";
import { MyCurrentBillHistoryPage } from "../pages/history/MyCurrentBillHistoryPage";
import { MyKhalaBillHistoryPage } from "../pages/history/MyKhalaBillHistoryPage";

export const myProfileRoutes = {
  path: ROUTES.MY_PROFILE,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="myProfile"
      fallback={<MyProfilePageSkeleton />}
    />
  ),
  children: [
    {
      element: (
        <RoleGuard
          allowedRoles={[
            ROLES.ADMIN,
            ROLES.MANAGER,
            ROLES.MEMBER,
            ROLES.SYSTEM_OWNER,
            ROLES.MESS_MALIK,
            ROLES.CURRENT_BILL_MANAGER,
            ROLES.KHALA_BILL_MANAGER,
          ]}
        />
      ),
      children: [
        {
          element: <MyProfilePage />,
          children: [
            {
              index: true,
              element: <MyProfileOverviewPage />,
            },
            {
              path: "deposit-history",
              element: <MyDepositHistoryPage />,
            },
            {
              path: "meal-history",
              element: <MyMealHistoryPage />,
            },
            {
              path: "eggs-history",
              element: <MyEggHistoryPage />,
            },
            {
              path: "current-bill-history",
              element: <MyCurrentBillHistoryPage />,
            },
            {
              path: "khala-bill-history",
              element: <MyKhalaBillHistoryPage />,
            },
          ],
        },
      ],
    },
  ],
};
