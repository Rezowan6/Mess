import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { MonitoringAlertTable } from "../components/MonitoringAlertTable";
import { MonitoringRouteTabs } from "../components/MonitoringRouteTabs";

export const MonitoringAlertsPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Open, acknowledged, and resolved operational alerts."
        action={null}
      >
        <MonitoringRouteTabs />
        <MonitoringAlertTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
