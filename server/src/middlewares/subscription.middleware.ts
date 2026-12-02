import type { NextFunction, Request, Response } from "express";

import { getTenantBaseContext } from "@/helpers/getTenantBaseContext.js";
import { auth, contextMiddleware } from "@/middlewares/index.js";
import { ApiError } from "@/utils/ApiError.js";

import { subscriptionAccessService } from "@/modules/subscription/subscriptionAccess.service.js";

export const moduleSubscriptionGuard =
  (moduleKey: string) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const { tenantId } = getTenantBaseContext(req);

      if (!tenantId) {
        throw new ApiError(400, "Tenant context missing.");
      }

      await subscriptionAccessService.requireModuleAccess(tenantId, moduleKey);

      next();
    } catch (error) {
      next(error);
    }
  };

/**
 * Backward compatibility for old feature-based routes.
 */
export const subscriptionGuard =
  (featureCode: string) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const { tenantId } = getTenantBaseContext(req);

      if (!tenantId) {
        throw new ApiError(400, "Tenant context missing.");
      }

      await subscriptionAccessService.requireFeature(tenantId, featureCode);

      next();
    } catch (error) {
      next(error);
    }
  };

export const moduleSubscriptionAccess = (moduleKey: string) => [
  auth,
  contextMiddleware,
  moduleSubscriptionGuard(moduleKey),
];
