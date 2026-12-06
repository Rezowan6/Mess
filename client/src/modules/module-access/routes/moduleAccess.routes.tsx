import { ModuleAccessPage } from "@/modules/module-access/pages/ModuleAccessPage";
import { RoleGuard } from "@/shared/guards/role.guard";
import { ROLES } from "@/shared/constants/roles";
import { ROUTES } from "@/shared/constants/routes";

export const moduleAccessRoutes = {
  path: ROUTES.MODULE_ACCESS,
  element: <RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]} />,
  children: [
    {
      index: true,
      element: <ModuleAccessPage />,
    },
  ],
};