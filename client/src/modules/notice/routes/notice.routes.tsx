import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { RoleGuard } from "@/shared/guards/role.guard";
import { NoticePage } from "../pages/NoticeListPage";
import { NoticeTableSkeleton } from "../components/NoticeTableSkeleton";
import { NoticeTable } from "../components/NoticeTable";

export const noticeRoutes = {
  path: ROUTES.NOTICE,

  element: (
    <ModuleSubscriptionGuard
      moduleKey="notice"
      fallback={<NoticeTableSkeleton />}
    />
  ),
  children: [
    {
      element: <RoleGuard allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.MEMBER]} />,
      children: [
        {
          element: <NoticePage />,
          children: [
            {
              index: true,
              element: <NoticeTable />,
            },
          ],
        },
      ],
    },
  ],
};
