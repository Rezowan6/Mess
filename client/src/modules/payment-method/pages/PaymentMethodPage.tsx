import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { AddPaymentMethodModal } from "../components/AddPaymentMethodModal";

export const PaymentMethodPage = () => {
  const [modalPath, setModalPath] = useState<string | null>(null);

  const location = useLocation();

  const isOpen = modalPath === location.pathname;

  return (
    <PermissionGuard permission={PERMISSIONS.PAYMENT_METHOD_VIEW}>
      <ManagementPage
        title="Payment Methods"
        description="Manage your payment accounts."
        action={
          <AddButton
            permission={PERMISSIONS.PAYMENT_METHOD_CREATE}
            label="Payment Method"
            onClick={() => setModalPath(location.pathname)}
          />
        }
      >
        <Outlet />
      </ManagementPage>

      {isOpen && (
        <AddPaymentMethodModal isOpen onClose={() => setModalPath(null)} />
      )}
    </PermissionGuard>
  );
};
