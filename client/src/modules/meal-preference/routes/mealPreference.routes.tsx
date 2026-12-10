import { ROUTES } from "@/shared/constants/routes";
import { ModuleSubscriptionGuard } from "@/shared/guards/moduleSubscription.guard";
import { MealPreferenceSkeleton } from "../components/MealPreferenceSkeleton";
import { MealPreferencePage } from "../pages/MealPreferencePage";

export const mealPreferenceRoutes = {
  path: ROUTES.PREFERENCE,
  element: (
    <ModuleSubscriptionGuard
      moduleKey="mealPreference"
      fallback={<MealPreferenceSkeleton />}
    />
  ),
  children: [
    {
      index: true,
      element: <MealPreferencePage />,
    },
  ],
};
