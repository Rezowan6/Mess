import { Router } from "express";

import {
  managementAccess,
  systemOwnerAccess,
} from "@/helpers/permission.js";
import {
  createPaymentMutationRateLimiter,
  createWebhookRateLimiter,
} from "@/middlewares/rateLimit.middleware.js";

import { PaymentController } from "./payment.controller.js";

const router = Router();

const controller = new PaymentController();
const paymentMutationRateLimiter = createPaymentMutationRateLimiter();
const webhookRateLimiter = createWebhookRateLimiter();

/**
 * Tenant Routes
 */

// Create payment
router.post(
  "/",
  paymentMutationRateLimiter,
  ...managementAccess,
  controller.create,
);

// Verify payment
router.post(
  "/:id/verify",
  paymentMutationRateLimiter,
  ...managementAccess,
  controller.verify,
);

// Payment history
router.get("/my-payments", ...managementAccess, controller.getMyPayments);

/**
 * System Owner Routes
 */

router.get(
  "/owner/pending",
  ...systemOwnerAccess,
  controller.getPendingPayments,
);

router.get(
  "/owner/processing",
  ...systemOwnerAccess,
  controller.getProcessingPayments,
);
router.get(
  "/subscription/:subscriptionId",
  ...managementAccess,
  controller.getBySubscription,
);
// Payment details
router.get("/:id", ...managementAccess, controller.getById);

/**
 * Gateway Webhook
 *
 * Webhook must NOT use tenant authentication.
 * Gateway verification is handled inside the service.
 */
router.post("/webhook/:gateway", webhookRateLimiter, controller.webhook);

// router.patch("/:id/success", ...systemOwnerAccess, controller.markAsSuccess);

router.patch(
  "/:id/failed",
  paymentMutationRateLimiter,
  ...systemOwnerAccess,
  controller.markAsFailed,
);

router.patch(
  "/:id/cancelled",
  paymentMutationRateLimiter,
  ...systemOwnerAccess,
  controller.markAsCancelled,
);

export default router;
