import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

export const useMemberTablePermissions = () => {
  const { canAny } = useRBAC();

  return {
    canViewActions: canAny([PERMISSIONS.USER_UPDATE, PERMISSIONS.USER_DELETE]),
  };
};
