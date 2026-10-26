import { Router } from "express";

import { auth } from "@/middlewares/auth.middleware.js";
import { validate } from "@/middlewares/validate.middleware.js";

import { pushSubscriptionController } from "./pushSubscription.controller.js";
import {
  pushSubscriptionIdParamsSchema,
  subscribePushSchema,
  unsubscribePushSchema,
} from "./pushSubscription.validation.js";

const router = Router();

// Device subscription is user-scoped, not tenant-scoped.
router.use(auth);

router.post(
  "/",
  validate({ body: subscribePushSchema }),
  pushSubscriptionController.subscribe,
);

router.get("/me", pushSubscriptionController.getMySubscriptions);

router.delete(
  "/",
  validate({ body: unsubscribePushSchema }),
  pushSubscriptionController.unsubscribe,
);

router.delete(
  "/:id",
  validate({ params: pushSubscriptionIdParamsSchema }),
  pushSubscriptionController.removeMySubscription,
);

export default router;
