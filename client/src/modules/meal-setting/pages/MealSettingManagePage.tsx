import { useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";

import { Settings } from "lucide-react";

import { EggRateCard } from "@/modules/egg-rate/components/EggRateCard.tsx";
import { MonthlyChargeSettingsCard } from "@/modules/monthly-charge/components/MonthlyChargeSettingsCard.tsx";
import { SoldProductCard } from "@/modules/sold-product/components/SoldProductCard.tsx";
import { MealSettingActions } from "../components/MealSettingActions.tsx";
import { MealSettingCard } from "../components/MealSettingCard";
import { MealSettingFormModal } from "../components/MealSettingFormModal";
import { MealSettingManageSkeleton } from "../components/MealSettingManageSkeleton.tsx";
import { useMealSetting } from "../hooks/useMealSetting";
import { useRBAC } from "@/shared/hooks/useRBAC.ts";

export const MealSettingManagePage = () => {
  const [isOpen, setIsOpen] = useState(false);

  const { data, isPending } = useMealSetting();

  const { canAny } = useRBAC();

  const setting = data?.data;

  return (
    <>
      {isPending ? (
        <MealSettingManageSkeleton />
      ) : setting ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <MealSettingActions
              setting={setting}
              onEdit={() => setIsOpen(true)}
            />
          </div>

          <div className="rounded-xl border border-theme-border p-6">
            <MealSettingCard setting={setting} />
          </div>

          {/* Egg Rate */}
          <div className="rounded-xl border border-theme-border p-6">
            <EggRateCard />
          </div>
          {/* Monthly charge defaults are tenant-level, not meal-session based. */}
          {canAny([
            PERMISSIONS.CURRENT_BILL_CREATE,
            PERMISSIONS.CURRENT_BILL_UPDATE,
            PERMISSIONS.KHALA_BILL_CREATE,
            PERMISSIONS.KHALA_BILL_UPDATE,
          ]) && <MonthlyChargeSettingsCard />}
          {/* Sold product amount */}
          <div className="rounded-xl border border-theme-border p-6">
            <SoldProductCard />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-4 py-10">
          <Settings size={40} className="opacity-50" />

          <p className="text-sm opacity-70">No meal setting configured yet.</p>

          <Button
            variant="success"
            permission={PERMISSIONS.MEAL_SETTING_CREATE}
            onClick={() => setIsOpen(true)}
          >
            Create Meal Setting
          </Button>
        </div>
      )}

      <MealSettingFormModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        setting={setting}
      />
    </>
  );
};
