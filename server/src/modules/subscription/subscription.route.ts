import { Router } from "express";

import {
  adminAndManagerAccess,
  systemOwnerAccess,
  tenantMemberAccess,
} from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import {
  subscriptionCancelSchema,
  subscriptionPlanChangeSchema,
} from "./subscription.validation.js";

import { SubscriptionController } from "./subscription.controller.js";

const controller = new SubscriptionController();

const router = Router();

// Tenant buy plan
router.post("/", ...adminAndManagerAccess, controller.create);
router.get("/access", ...tenantMemberAccess, controller.getAccessSnapshot);

// Get current active subscription
router.get("/current", ...tenantMemberAccess, controller.getCurrent);

// Tenant subscription history
router.get(
  "/my-subscriptions",
  ...tenantMemberAccess,
  controller.getTenantSubscriptions,
);

// Get single subscription
router.get("/:id", ...tenantMemberAccess, controller.getById);

// Activate subscription
// Payment gateway callback/webhook will use this
router.patch("/:id/activate", ...systemOwnerAccess, controller.activate);

router.post("/:id/renew", ...adminAndManagerAccess, controller.renew);

router.post(
  "/:id/change-plan",
  ...adminAndManagerAccess,
  validate({
    body: subscriptionPlanChangeSchema,
  }),
  controller.changePlan,
);

// Cancel subscription
router.patch(
  "/:id/cancel",
  ...adminAndManagerAccess,
  validate({
    body: subscriptionCancelSchema,
  }),
  controller.cancel,
);

export default router;
