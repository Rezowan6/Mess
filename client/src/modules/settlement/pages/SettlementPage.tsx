import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { SettlementFormModal } from "../components/AddSettlementModal";

export const SettlementPage = () => {
  const [modalPath, setModalPath] = useState<string | null>(null);

  const location = useLocation();

  const isOpen = modalPath === location.pathname;

  return (
    <PermissionGuard permission={PERMISSIONS.SETTLEMENT_VIEW}>
      <ManagementPage
        title="Settlements"
        description="Manage monthly settlements and member payments."
        action={
          <AddButton
            permission={PERMISSIONS.SETTLEMENT_CREATE}
            label="Settlement"
            onClick={() => setModalPath(location.pathname)}
          />
        }
      >
        <Outlet />
      </ManagementPage>

      {isOpen && (
        <SettlementFormModal isOpen onClose={() => setModalPath(null)} />
      )}
    </PermissionGuard>
  );
};
