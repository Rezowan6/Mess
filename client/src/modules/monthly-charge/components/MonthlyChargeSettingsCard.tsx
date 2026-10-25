import { useState } from "react";
import { WalletCards } from "lucide-react";

import { SettingsCard } from "@/modules/settings/components/SettingsCard";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { MonthlyChargeFormModal } from "./MonthlyChargeFormModal";
import { useMonthlyCharges } from "../hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES, type IMonthlyCharge, type MonthlyChargeCode } from "../types/monthlyCharge.types";

const CHARGE_ITEMS: Array<{ code: MonthlyChargeCode; title: string; description: string }> = [
  { code: MONTHLY_CHARGE_CODES.CURRENT_BILL, title: "Current Bill", description: "Default monthly electricity/current charge per member." },
  { code: MONTHLY_CHARGE_CODES.KHALA_BILL, title: "Khala Bill", description: "Default monthly Khala charge per member." },
];

export const MonthlyChargeSettingsCard = () => {
  const { data, isPending, isError } = useMonthlyCharges();
  const { can } = useRBAC();
  const [activeCode, setActiveCode] = useState<MonthlyChargeCode | null>(null);

  const charges = data?.data ?? [];
  const selectedItem = CHARGE_ITEMS.find((item) => item.code === activeCode);
  const selectedCharge = activeCode
    ? charges.find((charge) => charge.code === activeCode)
    : undefined;

  return (
    <>
      <SettingsCard
        title="Monthly Charges"
        description="Set reusable monthly amounts for Current Bill and Khala Bill. These defaults do not modify existing bills."
        icon={<WalletCards size={22} />}
      >
        {isPending ? (
          <Skeleton className="h-20 w-full" />
        ) : isError ? (
          <p role="alert" className="text-sm text-theme-danger">
            Unable to load monthly charges. Please try again.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {CHARGE_ITEMS.map((item) => {
              const charge = charges.find((entry) => entry.code === item.code);
              return (
                <div key={item.code} className="rounded-theme-md border border-theme-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-theme-text">{charge?.name ?? item.title}</h3>
                      <p className="mt-1 text-sm text-theme-text-muted">{item.description}</p>
                      <p className="mt-3 text-2xl font-bold text-theme-text">
                        {charge ? `৳ ${Number(charge.amount).toFixed(2)}` : "Not configured"}
                        <span className="ml-1 text-xs font-normal text-theme-text-muted">/ month / member</span>
                      </p>
                      {charge && !charge.isActive && (
                        <p className="mt-1 text-xs text-theme-warning">Inactive</p>
                      )}
                    </div>
                    {charge ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        permission={PERMISSIONS.MEAL_SETTING_UPDATE}
                        onClick={() => setActiveCode(item.code)}
                      >
                        Edit
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="success"
                        permission={PERMISSIONS.MEAL_SETTING_CREATE}
                        onClick={() => setActiveCode(item.code)}
                      >
                        Configure
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SettingsCard>

      {selectedItem && (
        <MonthlyChargeFormModal
          isOpen={Boolean(activeCode)}
          onClose={() => setActiveCode(null)}
          code={selectedItem.code}
          charge={selectedCharge as IMonthlyCharge | undefined}
        />
      )}
    </>
  );
};
