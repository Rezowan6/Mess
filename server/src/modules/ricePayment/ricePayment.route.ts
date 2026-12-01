import {
  allTenantAccess,
  adminAndManagerTenantAccess,
} from "@/helpers/permission.js";

import express from "express";

import { ricePaymentController } from "./ricePayment.controller.js";

const router = express.Router();

router.post("/", ...adminAndManagerTenantAccess, ricePaymentController.create);

router.get("/:riceId", ...allTenantAccess, ricePaymentController.getAll);

router.get(
  "/:riceId/total-paid",
  ...allTenantAccess,
  ricePaymentController.getTotalPaid,
);

router.get(
  "/:riceId/due",
  ...allTenantAccess,
  ricePaymentController.getRemainingDue,
);

router.get("/:riceId/:id", ...allTenantAccess, ricePaymentController.getById);

router.patch(
  "/:riceId/:id",
  ...adminAndManagerTenantAccess,
  ricePaymentController.update,
);

router.delete(
  "/:riceId/:id",
  ...adminAndManagerTenantAccess,
  ricePaymentController.delete,
);

export default router;
