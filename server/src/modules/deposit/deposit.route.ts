import express from "express";

import {
  adminAndManagerAccess,
  depositManagementAccess,
  depositReadAccess,
} from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import { depositController } from "./deposit.controller.js";
import {
  createDepositSchema,
  updateDepositSchema,
} from "./deposit.validation.js";

const router = express.Router();

/*
 * Note: subscription access for this module is enforced centrally in app.ts
 * via `moduleSubscriptionAccess("deposit")`; role policies live here only.
 */

router.post(
  "/",
  ...depositManagementAccess,
  validate({ body: createDepositSchema }),
  depositController.create,
);

router.get(
  "/member-summary",
  ...adminAndManagerAccess,
  depositController.getMemberDepositSummary,
);

router.get("/summary", ...adminAndManagerAccess, depositController.summary);

router.get(
  "/member/:memberId",
  ...depositReadAccess,
  depositController.getMemberDeposits,
);

router.get("/", ...depositReadAccess, depositController.getDeposits);

router.get("/:id", ...depositReadAccess, depositController.getById);

router.patch(
  "/:id",
  ...depositManagementAccess,
  validate({ body: updateDepositSchema }),
  depositController.update,
);

router.delete("/:id", ...depositManagementAccess, depositController.delete);

export default router;
