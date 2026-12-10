import LogoutSection from "@/modules/auth/components/LogoutSection";
import { MealSessionSettings } from "@/modules/meal-session/components/MealSessionSettings";
import { MealSettings } from "@/modules/meal-setting/components/MealSettings";
import { DataRecoverySettings } from "../components/DataRecoverySettings";
import { TenantSettings } from "../components/TenantSettings";
import { ThemeSettings } from "../components/ThemeSettings";
import { NotificationSettings } from "../components/NotificationSettings";
import { MonthlyChargeSettingsCard } from "@/modules/monthly-charge/components/MonthlyChargeSettingsCard";

export const GeneralSettingsPage = () => {
  return (
    <div className="space-y-6">
      <NotificationSettings />
      <MealSettings />
      <MealSessionSettings />
      <MonthlyChargeSettingsCard />
      <TenantSettings />
      <DataRecoverySettings />
      <ThemeSettings />
      <LogoutSection />
    </div>
  );
};
