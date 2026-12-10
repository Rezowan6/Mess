import { Pencil, WalletCards } from "lucide-react";
import { useState } from "react";

import { SettingsCard } from "@/modules/settings/components/SettingsCard";
import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS, type Permission } from "@/shared/constants/permissions";
import { useMonthlyCharges } from "../hooks/useMonthlyCharges";
import {
  MONTHLY_CHARGE_CODES,
  type IMonthlyCharge,
  type MonthlyChargeCode,
} from "../types/monthlyCharge.types";
import { MonthlyChargeFormModal } from "./MonthlyChargeFormModal";
import { useRBAC } from "@/shared/hooks/useRBAC";

const CHARGE_ITEMS: Array<{
  code: MonthlyChargeCode;
  title: string;
  description: string;
  createPermission: Permission;
  updatePermission: Permission;
}> = [
  {
    code: MONTHLY_CHARGE_CODES.CURRENT_BILL,
    title: "Current Bill",
    description: "Default monthly electricity/current charge per member.",
    createPermission: PERMISSIONS.CURRENT_BILL_CREATE,
    updatePermission: PERMISSIONS.CURRENT_BILL_UPDATE,
  },
  {
    code: MONTHLY_CHARGE_CODES.KHALA_BILL,
    title: "Khala Bill",
    description: "Default monthly Khala charge per member.",
    createPermission: PERMISSIONS.KHALA_BILL_CREATE,
    updatePermission: PERMISSIONS.KHALA_BILL_UPDATE,
  },
];

export const MonthlyChargeSettingsCard = () => {
  const { canAny } = useRBAC();

  const { data, isPending, isError, refetch, isFetching } = useMonthlyCharges();
  const [activeCode, setActiveCode] = useState<MonthlyChargeCode | null>(null);

  const charges = data?.data ?? [];

  const visibleChargeItems = CHARGE_ITEMS.filter((item) =>
    canAny([item.createPermission, item.updatePermission]),
  );

  const selectedItem = CHARGE_ITEMS.find((item) => item.code === activeCode);

  const selectedCharge = activeCode
    ? charges.find((charge) => charge.code === activeCode)
    : undefined;

  if (visibleChargeItems.length === 0) return null;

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
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p role="alert" className="text-sm text-theme-danger">
              Unable to load monthly charges. Please try again.
            </p>
            <Button
              variant="secondary"
              loading={isFetching}
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleChargeItems.map((item) => {
              const charge = charges.find((entry) => entry.code === item.code);

              return (
                <div
                  key={item.code}
                  className="flex min-h-full flex-col rounded-theme-md border border-theme-border p-4"
                >
                  {charge ? (
                    <>
                      <div className="flex flex-1 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-theme-text">
                            {charge.name}
                          </h3>
                          <p className="mt-1 text-sm text-theme-text-muted">
                            {item.description}
                          </p>
                          <p className="mt-3 text-2xl font-bold text-theme-text">
                            ৳ {Number(charge.amount).toFixed(2)}
                            <span className="ml-1 text-xs font-normal text-theme-text-muted">
                              / month / member
                            </span>
                          </p>
                          {!charge.isActive && (
                            <p className="mt-1 text-xs text-theme-warning">
                              Inactive
                            </p>
                          )}
                        </div>

                        <Button
                          unstyled
                          permission={
                            charge
                              ? item.updatePermission
                              : item.createPermission
                          }
                          aria-label={`Edit ${item.title} monthly charge`}
                          onClick={() => setActiveCode(item.code)}
                          leftIcon={<Pencil size={20} />}
                        />
                      </div>
                    </>
                  ) : (
                    <EmptyState
                      title={`No ${item.title} Configured`}
                      description={item.description}
                      action={
                        <Button
                          variant="success"
                          permission={item.createPermission}
                          onClick={() => setActiveCode(item.code)}
                        >
                          Configure
                        </Button>
                      }
                    />
                  )}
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
