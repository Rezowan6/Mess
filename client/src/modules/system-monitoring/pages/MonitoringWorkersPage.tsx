import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { MonitoringRouteTabs } from "../components/MonitoringRouteTabs";
import { WorkerStatusTable } from "../components/WorkerStatusTable";

export const MonitoringWorkersPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Worker presence, heartbeats, and last run status."
        action={null}
      >
        <MonitoringRouteTabs />
        <WorkerStatusTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
