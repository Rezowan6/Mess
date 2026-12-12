import { Router } from "express";
import { systemOwnerAccess } from "@/helpers/permission.js";
import { BillingMonitoringController } from "./billingMonitoring.controller.js";

const router = Router();
const controller = new BillingMonitoringController();

// All routes are strictly protected by systemOwnerAccess
router.get("/overview", systemOwnerAccess, controller.getOverview);
router.get("/payments", systemOwnerAccess, controller.listPayments);
router.get("/subscriptions", systemOwnerAccess, controller.listSubscriptions);
router.get("/reconciliation-jobs", systemOwnerAccess, controller.listReconciliationJobs);
router.post(
  "/payments/:paymentId/reconcile",
  systemOwnerAccess,
  controller.reconcilePayment,
);
router.post(
  "/subscriptions/:subscriptionId/retry-activation",
  systemOwnerAccess,
  controller.retryActivation,
);
router.post(
  "/tenants/module-access/diagnose",
  systemOwnerAccess,
  controller.diagnoseModuleAccess,
);
router.get(
  "/reconciliation-jobs/:jobId",
  systemOwnerAccess,
  controller.getJobDetails,
);
router.post(
  "/reconciliation-jobs/:jobId/retry",
  systemOwnerAccess,
  controller.retryJob,
);

export const billingMonitoringRouter = router;
