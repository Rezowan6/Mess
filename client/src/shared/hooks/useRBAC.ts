import { useMemo } from "react";

import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";

import type { Permission } from "../constants/permissions";
import { ROLE_PERMISSIONS } from "../constants/rolePermissions";
import { ROLES, type Role } from "../constants/roles";

/*
 * ============================================================================
 * CENTRALIZED CLIENT-SIDE AUTHORIZATION CONTEXT
 * ============================================================================
 *
 * Server is the single source of truth for authorization (see
 * `server/src/helpers/permission.ts`). This hook only reflects the server
 * policy for UI visibility / interaction control:
 *   - route guards
 *   - sidebar visibility
 *   - action button visibility
 *
 * Rules implemented here:
 *   1. The active role is ALWAYS resolved from the selected tenant
 *      membership stored in the tenant store — never recomputed from a
 *      stale copy of `user.tenantMemberships`. The tenant store is
 *      synchronized at login and on tenant switch, so its `role` is the
 *      authoritative membership role for the active tenant.
 *   2. SYSTEM_OWNER is a GLOBAL platform role, not a tenant membership
 *      role. It is resolved from the global user role and is kept fully
 *      separate from tenant-level resolution (it requires no tenant).
 *   3. When a system-owner selects a tenant workspace, the membership
 *      role from the tenant store wins for tenant-scoped checks.
 *   4. There is no wildcard (`*`) permission in the client policy
 *      registry, so wildcard handling has been removed.
 * ============================================================================
 */

export interface IRBAC {
  /** Active membership role for the selected tenant, or the global role. */
  role: Role | undefined;

  /** Whether the active user is the global platform owner. */
  isSystemOwner: boolean;

  /** Whether the user is operating inside a tenant workspace. */
  isTenantScoped: boolean;

  /** Flattened permission list for the active role (UI-only). */
  permissions: string[];

  /** Single-permission check. */
  can: (permission: Permission) => boolean;

  /** At-least-one-permission check. */
  canAny: (required: Permission[]) => boolean;

  /** All-permissions check. */
  canAll: (required: Permission[]) => boolean;
}

export const useRBAC = (): IRBAC => {
  const user = useAuthStore((state) => state.user);

  const currentTenant = useTenantStore((state) => state.currentTenant);

  const isSystemOwner = user?.role === ROLES.SYSTEM_OWNER;

  const role = useMemo<Role | undefined>(() => {
    /*
     * Tenant-scoped resolution (authoritative):
     * the role stored on the currently selected tenant is the active
     * membership role — it is kept in sync by login / tenant-switch logic.
     * This also covers a system-owner who selected a tenant workspace.
     */
    if (currentTenant?.role) {
      return currentTenant.role as Role;
    }

    /*
     * Global fallback: only the platform owner has meaningful access
     * without a tenant workspace.
     */
    if (isSystemOwner) {
      return ROLES.SYSTEM_OWNER;
    }

    return undefined;
  }, [currentTenant?.role, isSystemOwner]);

  const permissions = useMemo(() => {
    if (!role) return [];

    return ROLE_PERMISSIONS[role] ?? [];
  }, [role]);

  const can = (permission: Permission): boolean => {
    if (!role) return false;

    return permissions.includes(permission);
  };

  const canAny = (required: Permission[]): boolean =>
    required.some((permission) => can(permission));

  const canAll = (required: Permission[]): boolean =>
    required.every((permission) => can(permission));

  return {
    role,
    isSystemOwner,
    isTenantScoped: Boolean(currentTenant?.tenantId),
    permissions,
    can,
    canAny,
    canAll,
  };
};
