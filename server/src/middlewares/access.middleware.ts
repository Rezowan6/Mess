import { MemberRole } from "@/constans/index.js";

import {
  auth,
  contextMiddleware,
  role,
  mealSessionMiddleware,
} from "@/middlewares/index.js";

export type MemberRoleType = (typeof MemberRole)[keyof typeof MemberRole];

export interface AccessOptions {
  /**
   * Tenant-level roles allowed to pass.
   * Empty means "any active member of the tenant".
   */
  roles?: MemberRoleType[];

  /** Require an active tenant membership (default: true). */
  requireTenant?: boolean;

  /** Require X-Meal-Session-ID to resolve a meal session (default: true). */
  requireMealSession?: boolean;

  /**
   * Declared feature/module scope for documentation purposes.
   * Subscription/module enforcement is centralized in
   * `moduleSubscriptionAccess` (see subscription.middleware.ts), so this
   * field is intentionally descriptive only.
   */
  features?: string[];
}

/**
 * Composable access middleware factory.
 *
 * Responsibility of `access()`:
 *   1. authenticate the user (`auth`)
 *   2. resolve tenant membership context (`contextMiddleware`)
 *   3. resolve the meal session when required (`mealSessionMiddleware`)
 *   4. enforce tenant-level role policy (`role`)
 */
export const access = ({
  roles = [],
  requireTenant = true,
  requireMealSession = true,
}: AccessOptions = {}) => {
  const middlewares: any[] = [auth];

  if (requireTenant) {
    middlewares.push(contextMiddleware);
  }

  if (requireMealSession) {
    middlewares.push(mealSessionMiddleware);
  }

  if (roles.length) {
    middlewares.push(role(...roles));
  }

  return middlewares;
};
