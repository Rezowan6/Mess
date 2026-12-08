import { MemberRole } from "@/constans/index.js";
import { access } from "@/middlewares/access.middleware.js";
import { auth } from "@/middlewares/auth.middleware.js";
import { closedMealSession } from "@/middlewares/closedMealSession.middleware.js";
import { systemOwner } from "@/middlewares/systemOwner.middleware.js";

type MemberRoleType = (typeof MemberRole)[keyof typeof MemberRole];

export const allMemberRole = Object.values(MemberRole) as MemberRoleType[];

export const systemOwnerAccess = [auth, systemOwner];

export const adminAccess = access({
  roles: [MemberRole.ADMIN],
});
export const managerAccess = access({
  roles: [MemberRole.MANAGER],
});

export const adminAndManagerAccess = access({
  roles: [MemberRole.ADMIN, MemberRole.MANAGER],
});

export const allAccess = access({
  roles: [...allMemberRole],
});

export const adminAndManagerTenantAccess = access({
  roles: [MemberRole.ADMIN, MemberRole.MANAGER],
  requireMealSession: false,
});
export const adminAndManagerSystemOwnerTenantAccess = access({
  roles: [MemberRole.ADMIN, MemberRole.MANAGER, MemberRole.SYSTEM_OWNER],
  requireMealSession: false,
});

export const allTenantAccess = access({
  roles: [...allMemberRole],
  requireMealSession: false,
});

// Backward compatibility
export const mealSessionAdminAndManagerAccess = adminAndManagerTenantAccess;

export const mealSessionAllAccess = allTenantAccess;

// Settlement-specific access
export const settlementManagerAccess = [...managerAccess, closedMealSession];

export const settlementAllAccess = [...allAccess, closedMealSession];

export const settlementAdminAccess = [...adminAccess, closedMealSession];
export const settlementAdminAndManagerAccess = [
  ...adminAndManagerAccess,
  closedMealSession,
];
// Khala Bill management access
export const khalaBillManagementAccess = access({
  roles: [MemberRole.KHALA_BILL_MANAGER],
  requireMealSession: false,
});

// Current Bill management access
export const currentBillManagementAccess = access({
  roles: [MemberRole.CURRENT_BILL_MANAGER],
  requireMealSession: false,
});

// Current & Khala Bill management access
export const billManagementAccess = access({
  roles: [MemberRole.CURRENT_BILL_MANAGER, MemberRole.KHALA_BILL_MANAGER],
  requireMealSession: false,
});
