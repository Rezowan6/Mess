import { MealSettingManagePage } from "@/modules/meal-setting/pages/MealSettingManagePage";
import { MealSettingManageSkeleton } from "@/modules/meal-setting/components/MealSettingManageSkeleton";
import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { GeneralSettingsPage } from "../pages/GeneralSettingsPage";
import { SettingsPage } from "../pages/SettingsPage";

export const settingRoutes = {
  path: ROUTES.SETTINGS,
  element: <SettingsPage />,
  children: [
    {
      index: true,
      element: <GeneralSettingsPage />,
    },
    {
      path: "meal-setting",
      element: (
        <ModuleSubscriptionGuard
          moduleKey="mealSetting"
          fallback={<MealSettingManageSkeleton />}
        />
      ),
      children: [
        {
          index: true,
          element: <MealSettingManagePage />,
        },
      ],
    },
  ],
};
