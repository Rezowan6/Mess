import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { ModuleAccessHealthTable } from "../../components/billing/ModuleAccessHealthTable";
import { MonitoringRouteTabs } from "../../components/MonitoringRouteTabs";

export const BillingModuleAccessPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Effective module access health per tenant — recheck only; configuration stays in existing screens."
        action={null}
      >
        <MonitoringRouteTabs />
        <ModuleAccessHealthTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
