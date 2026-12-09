import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { PermissionGuard } from "@/shared/guards/permission.guard";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { useRBAC } from "@/shared/hooks/useRBAC";

import { MonthlyChargeFormModal } from "@/modules/monthly-charge/components/MonthlyChargeFormModal";
import { useMonthlyCharges } from "@/modules/monthly-charge/hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES } from "@/modules/monthly-charge/types/monthlyCharge.types";

import { KhalaBillFormModal } from "../components/KhalaBillFormModal";
import { getKhalaBillPageConfig } from "../configs/khalaBill.page.config";

export const KhalaBillPage = () => {
  const [khalaBillModalPath, setKhalaBillModalPath] = useState<string | null>(
    null,
  );
  const [dismissedChargeTenantId, setDismissedChargeTenantId] = useState<
    number | undefined
  >();

  const tenantId = useCurrentTenantId();
  const { can } = useRBAC();
  const location = useLocation();

  const {
    data: monthlyChargesData,
    isPending: chargesPending,
    isError: chargesError,
  } = useMonthlyCharges();

  const khalaCharge = monthlyChargesData?.data.find(
    (charge) => charge.code === MONTHLY_CHARGE_CODES.KHALA_BILL,
  );

  const isKhalaBillRoot =
    location.pathname === ROUTES.KHALA_BILL ||
    location.pathname === `${ROUTES.KHALA_BILL}/`;

  const isKhalaBillModalOpen = khalaBillModalPath === location.pathname;

  const isChargePromptOpen = Boolean(
    tenantId &&
    isKhalaBillRoot &&
    !chargesPending &&
    !chargesError &&
    !khalaCharge &&
    can(PERMISSIONS.KHALA_BILL_CREATE) &&
    dismissedChargeTenantId !== tenantId,
  );

  const page = getKhalaBillPageConfig({
    pathname: location.pathname,
    onAddKhalaBill: () => setKhalaBillModalPath(location.pathname),
  });

  return (
    <PermissionGuard permission={PERMISSIONS.KHALA_BILL_VIEW}>
      <ManagementPage
        title={page.title}
        description={page.description}
        action={
          <AddButton
            permission={PERMISSIONS.KHALA_BILL_CREATE}
            label={page.actionText}
            onClick={page.onAction}
          />
        }
      >
        <Outlet />
      </ManagementPage>

      {isKhalaBillModalOpen && (
        <KhalaBillFormModal
          isOpen
          onClose={() => setKhalaBillModalPath(null)}
        />
      )}

      <MonthlyChargeFormModal
        isOpen={isChargePromptOpen}
        onClose={() => setDismissedChargeTenantId(tenantId)}
        code={MONTHLY_CHARGE_CODES.KHALA_BILL}
      />
    </PermissionGuard>
  );
};
