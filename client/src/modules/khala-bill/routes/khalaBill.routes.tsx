import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { KhalaBillTable } from "../components/KhalaBillTable";
import { KhalaBillContentSkeleton } from "../components/skeleton/KhalaBillContentSkeleton";
import { DeletedKhalaBillsPage } from "../pages/DeletedKhalaBillsPage";
import { KhalaBillHistoryPage } from "../pages/KhalaBillHistoryPage";
import { KhalaBillPage } from "../pages/KhalaBillPage";

export const khalaBillRoutes = {
  path: ROUTES.KHALA_BILL,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="khalaBill"
      fallback={<KhalaBillContentSkeleton />}
    />
  ),
  children: [
    {
      element: <RoleGuard allowedRoles={[ROLES.KHALA_BILL_MANAGER]} />,
      children: [
        {
          element: <KhalaBillPage />,
          children: [
            { index: true, element: <KhalaBillTable /> },
            { path: "history/:userId", element: <KhalaBillHistoryPage /> },
            { path: "deleted", element: <DeletedKhalaBillsPage /> },
          ],
        },
      ],
    },
  ],
};
