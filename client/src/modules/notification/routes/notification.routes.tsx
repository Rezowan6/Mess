import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { NotificationPage } from "../pages/NotificationPage";

export const notificationRoutes = {
  path: ROUTES.NOTIFICATIONS,
  element: <ModuleSubscriptionGuard moduleKey="notification" />,
  children: [
    {
      index: true,
      element: <NotificationPage />,
    },
  ],
};
