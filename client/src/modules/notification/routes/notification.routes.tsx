import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { NotificationSkeleton } from "../components/NotificationSkeleton";
import { NotificationPage } from "../pages/NotificationPage";

export const notificationRoutes = {
  path: ROUTES.NOTIFICATIONS,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="notification"
      fallback={<NotificationSkeleton />}
    />
  ),
  children: [
    {
      index: true,
      element: <NotificationPage />,
    },
  ],
};
