import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { PaymentOperationsTable } from "../../components/billing/PaymentOperationsTable";
import { MonitoringRouteTabs } from "../../components/MonitoringRouteTabs";

export const BillingPaymentsPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Global payment operations — search stuck, failed, and mismatched payments."
        action={null}
      >
        <MonitoringRouteTabs />
        <PaymentOperationsTable />
      </ManagementPage>
    </PermissionGuard>
  );
};
