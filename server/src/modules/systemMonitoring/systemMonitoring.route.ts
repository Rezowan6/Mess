import { systemOwnerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { systemMonitoringController } from "./systemMonitoring.controller.js";
import {
  monitoringJobParamSchema,
  monitoringListQuerySchema,
} from "./systemMonitoring.validation.js";

const router = express.Router();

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

export default router;
