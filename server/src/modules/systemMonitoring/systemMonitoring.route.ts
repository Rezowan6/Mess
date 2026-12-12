import { systemOwnerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { systemMonitoringController } from "./systemMonitoring.controller.js";
import {
  alertIdParamSchema,
  alertListQuerySchema,
  monitoringJobParamSchema,
  monitoringListQuerySchema,
} from "./systemMonitoring.validation.js";
import { billingMonitoringRouter } from "./billing/billingMonitoring.route.js";

const router = express.Router();

router.use("/billing", ...systemOwnerAccess, billingMonitoringRouter);

router.get(
  "/overview",
  ...systemOwnerAccess,
  systemMonitoringController.overview,
);
router.get(
  "/workers",
  ...systemOwnerAccess,
  systemMonitoringController.workers,
);
router.get(
  "/jobs",
  ...systemOwnerAccess,
  validate({ query: monitoringListQuerySchema }),
  systemMonitoringController.jobs,
);
router.get(
  "/jobs/:source/:jobId",
  ...systemOwnerAccess,
  validate({ params: monitoringJobParamSchema }),
  systemMonitoringController.job,
);

router.get(
  "/alerts",
  ...systemOwnerAccess,
  validate({ query: alertListQuerySchema }),
  systemMonitoringController.alerts,
);
router.patch(
  "/alerts/:id/acknowledge",
  ...systemOwnerAccess,
  validate({ params: alertIdParamSchema }),
  systemMonitoringController.acknowledge,
);

export default router;
