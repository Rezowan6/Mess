import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { ReconciliationJobsTable } from "../../components/billing/ReconciliationJobsTable";
import { MonitoringRouteTabs } from "../../components/MonitoringRouteTabs";

export const BillingReconciliationJobsPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Billing reconciliation jobs, gateway processing history, and eligible retries."
        action={null}
      >
        <MonitoringRouteTabs />
        <ReconciliationJobsTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
