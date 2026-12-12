import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const SystemMonitoringPage = () => {
  const { can } = useRBAC();

  if (!can(PERMISSIONS.SYSTEM_MANAGE)) {
    return null;
  }

  return (
    <ManagementPage
      title="System Monitoring"
      description="Workers, jobs, and alerts."
      action={null}
    >
      {null}
    </ManagementPage>
  );
};
