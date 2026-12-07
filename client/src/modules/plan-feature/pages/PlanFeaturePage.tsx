import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { PlanFeatureFormModal } from "../components/PlanFeatureFormModal";
import { getPlanFeaturePageConfig } from "../configs/planFeature.page.config";

export const PlanFeaturePage = () => {
  const location = useLocation();

  return (
    <PermissionGuard permission={PERMISSIONS.PLAN_FEATURE_VIEW}>
      <PlanFeaturePageContent
        key={location.pathname}
        pathname={location.pathname}
      />
    </PermissionGuard>
  );
};

const PlanFeaturePageContent = ({ pathname }: { pathname: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentPage = getPlanFeaturePageConfig({
    pathname,
  });

  return (
    <ManagementPage
      title={currentPage.title}
      description={currentPage.description}
      action={
        <Button
          variant="success"
          permission={PERMISSIONS.PLAN_FEATURE_CREATE}
          onClick={() => setIsOpen(true)}
        >
          Add Plan Feature
        </Button>
      }
      footer={currentPage.footer}
    >
      <Outlet />

      <PlanFeatureFormModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </ManagementPage>
  );
};
