import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { PermissionGuard } from "@/shared/guards/permission.guard";
import { KhalaBillFormModal } from "../components/KhalaBillFormModal";
import { MonthlyChargeFormModal } from "@/modules/monthly-charge/components/MonthlyChargeFormModal";
import { useMonthlyCharges } from "@/modules/monthly-charge/hooks/useMonthlyCharges";
import { MONTHLY_CHARGE_CODES } from "@/modules/monthly-charge/types/monthlyCharge.types";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { getKhalaBillPageConfig } from "../configs/khalaBill.page.config";

export const KhalaBillPage = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isChargePromptOpen, setIsChargePromptOpen] = useState(false);
  const [promptedTenantId, setPromptedTenantId] = useState<
    number | undefined
  >();
  const tenantId = useCurrentTenantId();
  const { can } = useRBAC();
  const {
    data: monthlyChargesData,
    isPending: chargesPending,
    isError: chargesError,
  } = useMonthlyCharges();
  const khalaCharge = monthlyChargesData?.data.find(
    (charge) => charge.code === MONTHLY_CHARGE_CODES.KHALA_BILL,
  );
  const location = useLocation();
  useEffect(() => setIsOpen(false), [location.pathname]);

  useEffect(() => {
    const isKhalaBillRoot =
      location.pathname === ROUTES.KHALA_BILL ||
      location.pathname === `${ROUTES.KHALA_BILL}/`;
    if (
      !tenantId ||
      !isKhalaBillRoot ||
      chargesPending ||
      chargesError ||
      khalaCharge ||
      !can(PERMISSIONS.KHALA_BILL_CREATE)
    )
      return;
    if (promptedTenantId === tenantId) return;
    setPromptedTenantId(tenantId);
    setIsChargePromptOpen(true);
  }, [
    tenantId,
    location.pathname,
    chargesPending,
    chargesError,
    khalaCharge,
    can,
    promptedTenantId,
  ]);

  useEffect(() => {
    if (promptedTenantId !== undefined && promptedTenantId !== tenantId) {
      setPromptedTenantId(undefined);
      setIsChargePromptOpen(false);
    }
  }, [tenantId, promptedTenantId]);
  const page = getKhalaBillPageConfig({
    pathname: location.pathname,
    onAddKhalaBill: () => setIsOpen(true),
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
      {isOpen && <KhalaBillFormModal isOpen onClose={() => setIsOpen(false)} />}
      <MonthlyChargeFormModal
        isOpen={isChargePromptOpen && !khalaCharge}
        onClose={() => setIsChargePromptOpen(false)}
        code={MONTHLY_CHARGE_CODES.KHALA_BILL}
      />
    </PermissionGuard>
  );
};
