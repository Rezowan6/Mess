import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { BillingIncidentList } from "../../components/billing/BillingIncidentList";
import { BillingOverviewCards } from "../../components/billing/BillingOverviewCards";
import { MonitoringRouteTabs } from "../../components/MonitoringRouteTabs";

export const BillingMonitoringPage = () => {
  return (
    <PermissionGuard permission={PERMISSIONS.SYSTEM_MANAGE}>
      <ManagementPage
        title="System Monitoring"
        description="Payment, subscription, and module-access health across all tenants."
        action={null}
      >
        <MonitoringRouteTabs />
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-theme-text">
              Billing overview
            </h2>
            <BillingOverviewCards />
          </section>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-theme-text">
              Billing incidents
            </h2>
            <BillingIncidentList />
          </section>
        </div>
      </ManagementPage>
    </PermissionGuard>
  );
};
