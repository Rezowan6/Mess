import { HEADERS, MemberRole } from "@/constans/index.js";
import { access, MemberRoleType } from "@/middlewares/access.middleware.js";
import { auth } from "@/middlewares/auth.middleware.js";
import { closedMealSession } from "@/middlewares/closedMealSession.middleware.js";
import { contextMiddleware, role } from "@/middlewares/index.js";
import { systemOwner } from "@/middlewares/systemOwner.middleware.js";
import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@/utils/ApiError.js";

/*
 * ============================================================================
 * CENTRALIZED ACCESS POLICY REGISTRY
 * ============================================================================
 *
 * Single source of truth for every route-level access policy in the server.
 *
 * Rules:
 *   - Routers MUST import their policy from this file; never compose
 *     ad-hoc middleware chains inline.
 *   - Global (system-owner) access and tenant-membership access are kept
 *     strictly separate.
 *   - SYSTEM_OWNER is a platform role, not a tenant member role, so it is
 *     NEVER part of tenant-level policies (e.g. `tenantMemberAccess`).
 *     System owner can only reach tenant resources through explicitly
 *     granted policies (currently: audit logs).
 *
 * Policy naming convention:
 *   <domain><Action>Access  ->  e.g. tenantCreateAccess, currentBillReadAccess
 * ============================================================================
 */

/** Roles that represent a regular tenant membership. */
export const tenantMemberRoles: MemberRoleType[] = [
  MemberRole.ADMIN,
  MemberRole.MANAGER,
  MemberRole.MEMBER,
  MemberRole.MESS_MALIK,
  MemberRole.KHALA_BILL_MANAGER,
  MemberRole.CURRENT_BILL_MANAGER,
];

/** Management roles (day-to-day mess administration). */
export const managementRoles: MemberRoleType[] = [
  MemberRole.ADMIN,
  MemberRole.MANAGER,
];

/**
 * Global platform access — SYSTEM_OWNER only (global `user.role`).
 * Does NOT require tenant membership.
 */
export const systemOwnerAccess = [auth, systemOwner];

/* --------------------------------------------------------------------------
 * Generic tenant-level policies
 * ----------------------------------------------------------------------- */

/** Every tenant member role, tenant context required, no meal session. */
export const tenantMemberAccess = access({
  roles: [...tenantMemberRoles],
  requireMealSession: false,
});

/** Management only (admin + manager), tenant context required. */
export const managementAccess = access({
  roles: [...managementRoles],
  requireMealSession: false,
});

/** Tenant-level role checks for operations that do not use a meal session. */
export const adminTenantAccess = access({
  roles: [MemberRole.ADMIN],
  requireMealSession: false,
});

export const managerTenantAccess = access({
  roles: [MemberRole.MANAGER],
  requireMealSession: false,
});

/** Meal-session scoped policies (require X-Meal-Session-ID). */
export const mealSessionMemberAccess = access({
  roles: [...tenantMemberRoles],
});

export const mealSessionManagementAccess = access({
  roles: [...managementRoles],
});

/* --------------------------------------------------------------------------
 * Tenant creation
 * --------------------------------------------------------------------------
 * Business rule: any authenticated user may create a tenant (mess) — but the
 * tenant service itself enforces "one admin-owned mess per user".
 */
export const tenantCreateAccess = [auth];

/* --------------------------------------------------------------------------
 * Bill read / management policies
 * --------------------------------------------------------------------------
 * Read: every tenant member can view their tenant's bills.
 * Management: dedicated bill-manager roles only.
 */
export const currentBillManagementAccess = access({
  roles: [MemberRole.CURRENT_BILL_MANAGER],
  requireMealSession: false,
});
export const currentBillReadAccess = currentBillManagementAccess;

export const khalaBillManagementAccess = access({
  roles: [MemberRole.KHALA_BILL_MANAGER],
  requireMealSession: false,
});
export const khalaBillReadAccess = khalaBillManagementAccess;

export const billManagementAccess = access({
  roles: [MemberRole.CURRENT_BILL_MANAGER, MemberRole.KHALA_BILL_MANAGER],
  requireMealSession: false,
});

/* --------------------------------------------------------------------------
 * Deposit policies
 * --------------------------------------------------------------------------
 * Read: all tenant members. Manage: manager only. Summaries: management.
 */
export const depositReadAccess = mealSessionMemberAccess;
export const depositManagementAccess = access({
  roles: [MemberRole.MANAGER],
});
export const depositSummaryAccess = mealSessionManagementAccess;

/* --------------------------------------------------------------------------
 * Payment method policies
 * --------------------------------------------------------------------------
 * Server is authoritative: only managers may create/update/delete payment
 * methods. Read is available to all tenant members (billing flows need it).
 */
export const paymentMethodReadAccess = tenantMemberAccess;
export const paymentMethodManagementAccess = access({
  roles: [MemberRole.MANAGER],
  requireMealSession: false,
});

/* --------------------------------------------------------------------------
 * Settlement-specific (closed meal session required)
 * ----------------------------------------------------------------------- */
export const settlementManagerAccess = [
  ...mealSessionManagementAccess,
  closedMealSession,
];
export const settlementMemberAccess = [
  ...mealSessionMemberAccess,
  closedMealSession,
];
export const settlementAdminAccess = [
  ...access({ roles: [MemberRole.ADMIN] }),
  closedMealSession,
];
export const settlementManagementAccess = [
  ...mealSessionManagementAccess,
  closedMealSession,
];

/* --------------------------------------------------------------------------
 * Backward-compatible aliases
 * --------------------------------------------------------------------------
 * Kept so existing imports keep compiling; prefer the canonical names above
 * and remove these once all modules are migrated.
 */
export const allMemberRole = tenantMemberRoles;

export const adminAccess = access({
  roles: [MemberRole.ADMIN],
});

export const managerAccess = access({
  roles: [MemberRole.MANAGER],
});

export const adminAndManagerAccess = managementAccess;

export const allAccess = mealSessionMemberAccess;

export const adminAndManagerTenantAccess = managementAccess;

const auditTenantContext = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (req.user?.role === MemberRole.SYSTEM_OWNER) {
    const tenantId = Number(req.get(HEADERS.TENANT_ID));
    if (!Number.isSafeInteger(tenantId) || tenantId <= 0) {
      throw new ApiError(400, "A valid tenant ID is required.");
    }
    return next();
  }

  return contextMiddleware(req, res, next);
};

const auditRoleAccess = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role === MemberRole.SYSTEM_OWNER) {
    return next();
  }

  return role(MemberRole.ADMIN, MemberRole.MANAGER)(req, res, next);
};

export const adminAndManagerSystemOwnerTenantAccess = [
  auth,
  auditTenantContext,
  auditRoleAccess,
];

export const allTenantAccess = tenantMemberAccess;

export const mealSessionAdminAndManagerAccess = mealSessionManagementAccess;

export const mealSessionAllAccess = mealSessionMemberAccess;

export const settlementAllAccess = settlementMemberAccess;
export const settlementAdminAndManagerAccess = settlementManagementAccess;
