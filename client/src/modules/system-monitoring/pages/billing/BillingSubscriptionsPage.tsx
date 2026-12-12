import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { SubscriptionOperationsTable } from "../../components/billing/SubscriptionOperationsTable";
import { MonitoringRouteTabs } from "../../components/MonitoringRouteTabs";

export const BillingSubscriptionsPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Subscription lifecycle diagnostics and activation recovery."
        action={null}
      >
        <MonitoringRouteTabs />
        <SubscriptionOperationsTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
