import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { CurrentBillFormModal } from "../components/CurrentBillFormModal";
import { getCurrentBillPageConfig } from "../configs/currentBill.page.config";

import { MonthlyChargeFormModal } from "@/modules/monthly-charge/components/MonthlyChargeFormModal";
import { useMonthlyCharges } from "@/modules/monthly-charge/hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES } from "@/modules/monthly-charge/types/monthlyCharge.types";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { PermissionGuard } from "@/shared/guards/permission.guard";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const CurrentBillPage = () => {
  const [currentBillModalPath, setCurrentBillModalPath] = useState<
    string | null
  >(null);

  const [dismissedChargeTenantId, setDismissedChargeTenantId] = useState<
    number | undefined
  >();

  const location = useLocation();
  const tenantId = useCurrentTenantId();
  const { can } = useRBAC();

  const {
    data: monthlyChargesData,
    isPending: chargesPending,
    isError: chargesError,
  } = useMonthlyCharges();

  const currentBillCharge = monthlyChargesData?.data.find(
    (charge) => charge.code === MONTHLY_CHARGE_CODES.CURRENT_BILL,
  );

  const isCurrentBillRoot =
    location.pathname === ROUTES.CURRENT_BILL ||
    location.pathname === `${ROUTES.CURRENT_BILL}/`;

  const isCurrentBillOpen = currentBillModalPath === location.pathname;

  const isChargePromptOpen = Boolean(
    tenantId &&
    isCurrentBillRoot &&
    !chargesPending &&
    !chargesError &&
    !currentBillCharge &&
    can(PERMISSIONS.CURRENT_BILL_VIEW) &&
    can(PERMISSIONS.CURRENT_BILL_CREATE) &&
    dismissedChargeTenantId !== tenantId,
  );

  const currentPage = getCurrentBillPageConfig({
    pathname: location.pathname,
    onAddCurrentBill: () => setCurrentBillModalPath(location.pathname),
  });

  return (
    <PermissionGuard permission={PERMISSIONS.CURRENT_BILL_VIEW}>
      <ManagementPage
        title={currentPage.title}
        description={currentPage.description}
        action={
          <AddButton
            permission={PERMISSIONS.CURRENT_BILL_CREATE}
            label={currentPage.actionText}
            onClick={currentPage.onAction}
          />
        }
      >
        <Outlet />
      </ManagementPage>

      {isCurrentBillOpen && (
        <CurrentBillFormModal
          isOpen
          onClose={() => setCurrentBillModalPath(null)}
        />
      )}

      <MonthlyChargeFormModal
        isOpen={isChargePromptOpen}
        onClose={() => setDismissedChargeTenantId(tenantId)}
        code={MONTHLY_CHARGE_CODES.CURRENT_BILL}
      />
    </PermissionGuard>
  );
};
