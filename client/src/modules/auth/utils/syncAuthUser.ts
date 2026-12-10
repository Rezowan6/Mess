import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";

import type { IAuthUser } from "../types/auth.types";

export const syncAuthUser = (user: IAuthUser): void => {
  // Update global authenticated user state
  useAuthStore.getState().setUser(user);

  const tenantStore = useTenantStore.getState();
  const memberships = user.tenantMemberships ?? [];

  if (memberships.length === 0) {
    tenantStore.clearTenant();
    return;
  }

  // Preserve currently selected tenant
  const currentTenantId = tenantStore.currentTenant?.tenantId;

  const membership =
    memberships.find((item) => item.tenantId === currentTenantId) ??
    memberships[0];

  if (!membership?.tenant) {
    tenantStore.clearTenant();
    return;
  }

  // Update active tenant role and membership
  tenantStore.setTenant({
    tenantId: membership.tenantId,
    role: membership.role,
    status: membership.status,
    tenant: membership.tenant,
  });
};
