import { Router } from "express";
import { systemOwnerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import { createNotificationMonitoringBatchRateLimiter } from "@/middlewares/rateLimit.middleware.js";
import { notificationMonitoringController } from "./notificationMonitoring.controller.js";
import {
  notificationMonitoringListQuerySchema,
  notificationMonitoringSourceEventParamSchema,
  notificationMonitoringTenantParamSchema,
  notificationMonitoringUserParamSchema,
  notificationMonitoringStageParamSchema,
  notificationMonitoringRetryBatchSchema,
} from "./notificationMonitoring.validation.js";

const router = Router();

router.use(...systemOwnerAccess);

router.get(
  "/overview",
  validate({ query: notificationMonitoringListQuerySchema }),
  notificationMonitoringController.getOverview,
);
router.get(
  "/notifications",
  validate({ query: notificationMonitoringListQuerySchema }),
  notificationMonitoringController.getNotifications,
);
router.get(
  "/notifications/:source/:sourceEventId",
  validate({ params: notificationMonitoringSourceEventParamSchema }),
  notificationMonitoringController.getNotification,
);
router.get(
  "/tenants",
  validate({ query: notificationMonitoringListQuerySchema }),
  notificationMonitoringController.getTenantSummaries,
);
router.get(
  "/tenants/:tenantId",
  validate({ params: notificationMonitoringTenantParamSchema }),
  notificationMonitoringController.getTenantSummary,
);
router.post(
  "/notifications/:source/:sourceEventId/stages/:stage/retry",
  validate({ params: notificationMonitoringStageParamSchema }),
  notificationMonitoringController.retryStage,
);
router.post(
  "/retry-batch",
  createNotificationMonitoringBatchRateLimiter(),
  validate({ body: notificationMonitoringRetryBatchSchema }),
  notificationMonitoringController.retryBatch,
);
router.get(
  "/members/:userId",
  validate({ params: notificationMonitoringUserParamSchema }),
  notificationMonitoringController.getMemberHistory,
);

export default router;
