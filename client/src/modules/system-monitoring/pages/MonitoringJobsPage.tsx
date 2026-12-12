import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { JobMonitorTable } from "../components/JobMonitorTable";
import { MonitoringRouteTabs } from "../components/MonitoringRouteTabs";

export const MonitoringJobsPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Background jobs across generation, approval, bills, and notification outboxes."
        action={null}
      >
        <MonitoringRouteTabs />
        <JobMonitorTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
