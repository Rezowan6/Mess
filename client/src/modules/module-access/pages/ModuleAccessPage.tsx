import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

import { ModuleAccessTable } from "../components/ModuleAccessTable";

export const ModuleAccessPage = () => {
  const { can } = useRBAC();

  if (!can(PERMISSIONS.SYSTEM_MANAGE)) {
    return null;
  }

  return (
    <ManagementPage
      title="Module Access"
      description="Manage global module access configurations. Changes affect module availability across all tenants."
      action={null}
    >
      <ModuleAccessTable />
    </ManagementPage>
  );
};