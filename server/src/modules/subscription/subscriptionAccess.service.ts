import { ApiError } from "@/utils/ApiError.js";

import { moduleAccessRepository } from "../moduleAccess/moduleAccess.repository.js";
import { planFeatureRepository } from "../planFeature/planFeature.repository.js";
import { subscriptionRepository } from "./subscription.repository.js";

export class SubscriptionAccessService {
  async canAccessModule(tenantId: number, moduleKey: string): Promise<boolean> {
    const moduleConfig =
      await moduleAccessRepository.findActiveByModuleKey(moduleKey);

    if (!moduleConfig) {
      throw new ApiError(404, "Module access configuration not found.");
    }

    if (moduleConfig.accessMode === "FREE") {
      return true;
    }

    const subscription =
      await subscriptionRepository.findCurrentSubscription(tenantId);

    if (!subscription) {
      return false;
    }

    const entitlementKey =
      moduleConfig.entitlementKey ?? moduleConfig.moduleKey;

    const planFeatures = await planFeatureRepository.findByPlanAndFeatureSlug(
      subscription.planId,
      entitlementKey,
    );

    return planFeatures.length > 0;
  }

  async requireModuleAccess(
    tenantId: number,
    moduleKey: string,
  ): Promise<void> {
    const hasAccess = await this.canAccessModule(tenantId, moduleKey);

    if (!hasAccess) {
      throw new ApiError(
        403,
        `Your current subscription does not support the ${moduleKey} module.`,
      );
    }
  }

  async getModuleAccessSnapshot(tenantId: number) {
    const configs = await moduleAccessRepository.findAllActive();

    const subscription =
      await subscriptionRepository.findCurrentSubscription(tenantId);

    const modules = await Promise.all(
      configs.map(async (config) => {
        if (config.accessMode === "FREE") {
          return {
            moduleKey: config.moduleKey,
            displayName: config.displayName,
            accessMode: config.accessMode,
            entitlementKey: config.entitlementKey,
            hasAccess: true,
          };
        }

        if (!subscription) {
          return {
            moduleKey: config.moduleKey,
            displayName: config.displayName,
            accessMode: config.accessMode,
            entitlementKey: config.entitlementKey,
            hasAccess: false,
          };
        }

        const entitlementKey = config.entitlementKey ?? config.moduleKey;

        const entitlement =
          await planFeatureRepository.findByPlanAndFeatureSlug(
            subscription.planId,
            entitlementKey,
          );

        return {
          moduleKey: config.moduleKey,
          displayName: config.displayName,
          accessMode: config.accessMode,
          entitlementKey,
          hasAccess: entitlement.length > 0,
        };
      }),
    );

    return {
      subscription: subscription
        ? {
            id: subscription.id,
            planId: subscription.planId,
            status: subscription.status,
            endDate: subscription.endDate,
          }
        : null,
      modules,
    };
  }

  /**
   * Backward-compatible feature access.
   * Existing callers can continue using featureCode
   * until Phase 5 route migration is completed.
   */
  async canAccessFeature(
    tenantId: number,
    featureCode: string,
  ): Promise<boolean> {
    const subscription =
      await subscriptionRepository.findCurrentSubscription(tenantId);

    if (!subscription) {
      return false;
    }

    const planFeatures = await planFeatureRepository.findByPlanAndFeatureSlug(
      subscription.planId,
      featureCode,
    );

    return planFeatures.length > 0;
  }

  async requireFeature(tenantId: number, featureCode: string): Promise<void> {
    const hasAccess = await this.canAccessFeature(tenantId, featureCode);

    if (!hasAccess) {
      throw new ApiError(
        403,
        `Your current subscription does not support ${featureCode}.`,
      );
    }
  }
}

export const subscriptionAccessService = new SubscriptionAccessService();
