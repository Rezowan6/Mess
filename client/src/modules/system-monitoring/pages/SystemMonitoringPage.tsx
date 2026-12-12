import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { MonitoringOverviewCards } from "../components/MonitoringOverviewCards";
import { MonitoringRouteTabs } from "../components/MonitoringRouteTabs";

export const SystemMonitoringPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Workers, background jobs, and operational alerts."
        action={null}
      >
        <MonitoringRouteTabs />
        <MonitoringOverviewCards />
      </ManagementPage>
    </PermissionGuard>
  );
};
